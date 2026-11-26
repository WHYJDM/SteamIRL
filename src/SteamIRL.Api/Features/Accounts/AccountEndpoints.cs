using System.Security.Claims;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using SteamIRL.Api.Data;

namespace SteamIRL.Api.Features.Accounts;

public static class AccountEndpoints
{
    public static void MapAccounts(this IEndpointRouteBuilder endpoints)
    {
        var auth = endpoints.MapGroup("/api/auth").AddEndpointFilter<CsrfFilter>();
        auth.MapGet("/csrf", (HttpContext context, IAntiforgery antiforgery) =>
        {
            return Results.Ok(new { token = antiforgery.GetAndStoreTokens(context).RequestToken });
        });
        auth.MapGet("/session", async (HttpContext context, AppDbContext db) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var id = context.User.FindFirstValue(ClaimTypes.NameIdentifier);
            var user = Guid.TryParse(id, out var userId) ? await Me(db, userId, context.RequestAborted) : null;
            return Results.Ok(new { user });
        });
        auth.MapPost("/register", Register).RequireRateLimiting("auth");
        auth.MapPost("/login", Login).RequireRateLimiting("auth");
        auth.MapPost("/logout", async (SignInManager<ApplicationUser> signInManager) =>
        {
            await signInManager.SignOutAsync();
            return Results.NoContent();
        }).RequireAuthorization();

        var me = endpoints.MapGroup("/api/me").RequireAuthorization().AddEndpointFilter<CsrfFilter>();
        me.MapGet("", async (HttpContext context, AppDbContext db) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var profile = await Me(db, UserId(context.User), context.RequestAborted);
            return profile is null ? Results.Unauthorized() : Results.Ok(profile);
        });
        me.MapPatch("/profile", UpdateProfile);
        endpoints.MapGet("/api/profiles/{userId:guid}", async (Guid userId, AppDbContext db, CancellationToken ct) =>
        {
            var profile = await db.PublicProfiles.AsNoTracking().Where(p => p.UserId == userId)
                .Select(p => new PublicProfileResponse(p.UserId, p.DisplayName, p.AvatarUrl, p.BackgroundUrl, p.ThemeColor)).SingleOrDefaultAsync(ct);
            return profile is null ? Results.NotFound() : Results.Ok(profile);
        });
        endpoints.MapGet("/api/profiles/{userId:guid}/comments", GetComments);
        endpoints.MapPost("/api/profiles/{userId:guid}/comments", AddComment)
            .RequireAuthorization().AddEndpointFilter<CsrfFilter>().RequireRateLimiting("comments");
        endpoints.MapDelete("/api/profiles/{userId:guid}/comments/{commentId:guid}", DeleteComment)
            .RequireAuthorization().AddEndpointFilter<CsrfFilter>();
    }

    private static async Task<IResult> Register(RegisterRequest request, UserManager<ApplicationUser> users,
        SignInManager<ApplicationUser> signInManager, AppDbContext db, HttpContext context, ILoggerFactory loggerFactory)
    {
        var email = request.Email?.Trim() ?? "";
        var displayName = request.DisplayName?.Trim() ?? "";
        var errors = new Dictionary<string, string[]>();
        if (!AccountRules.IsValidEmail(email)) errors["email"] = ["Укажи корректный email."];
        if (!AccountRules.IsValidDisplayName(displayName)) errors["displayName"] = ["Псевдоним должен содержать от 2 до 60 символов без управляющих знаков."];
        if (!AccountRules.IsValidPassword(request.Password)) errors["password"] = ["Пароль должен содержать от 10 до 128 символов, заглавную и строчную латинские буквы, цифру."];
        if (errors.Count > 0) return Results.ValidationProblem(errors);
        if (await users.FindByEmailAsync(email) is not null) return DuplicateEmail();

        var id = Guid.NewGuid();
        var user = new ApplicationUser { Id = id, UserName = id.ToString("N"), Email = email,
            Profile = new PublicProfile { UserId = id, DisplayName = displayName } };
        IdentityResult result;
        try { result = await users.CreateAsync(user, request.Password!); }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            return DuplicateEmail();
        }
        catch (Exception exception)
        {
            LogRegistrationFailure(loggerFactory, "persistence", exception);
            throw;
        }
        if (!result.Succeeded && result.Errors.Any(error => error.Code == "DuplicateEmail")) return DuplicateEmail();
        if (!result.Succeeded)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["email"] = ["Не удалось создать аккаунт. Проверь данные."] });
        try { await signInManager.SignInAsync(user, isPersistent: true); }
        catch (Exception exception)
        {
            LogRegistrationFailure(loggerFactory, "sign-in", exception);
            throw;
        }
        context.Response.Headers.CacheControl = "no-store";
        try { return Results.Created($"/api/profiles/{id}", await Me(db, id, context.RequestAborted)); }
        catch (Exception exception)
        {
            LogRegistrationFailure(loggerFactory, "profile-read", exception);
            throw;
        }
    }

    private static async Task<IResult> Login(LoginRequest request, UserManager<ApplicationUser> users,
        SignInManager<ApplicationUser> signInManager, AppDbContext db, HttpContext context,
        IPasswordHasher<ApplicationUser> passwordHasher)
    {
        const string failure = "Не удалось войти. Проверь email и пароль или попробуй позже.";
        var email = request.Email?.Trim() ?? "";
        if (!AccountRules.IsLoginPayloadAcceptable(email, request.Password))
            return Results.Problem(statusCode: 401, title: failure);
        var password = request.Password!;
        var user = await users.FindByEmailAsync(email);
        if (user is null)
        {
            // Spend a password verification even for unknown accounts.
            passwordHasher.VerifyHashedPassword(new ApplicationUser(), DummyPasswordHash.Value, password);
            return Results.Problem(statusCode: 401, title: failure);
        }
        var result = await signInManager.PasswordSignInAsync(user, password, isPersistent: true, lockoutOnFailure: true);
        if (!result.Succeeded) return Results.Problem(statusCode: 401, title: failure);
        context.Response.Headers.CacheControl = "no-store";
        return Results.Ok(await Me(db, user.Id, context.RequestAborted));
    }

    private static async Task<IResult> UpdateProfile(UpdateProfileRequest request, HttpContext context, AppDbContext db)
    {
        var displayName = request.DisplayName?.Trim() ?? "";
        var avatarUrl = request.AvatarUrl?.Trim();
        var backgroundUrl = request.BackgroundUrl?.Trim();
        var themeColor = request.ThemeColor?.Trim().ToLowerInvariant();
        var errors = new Dictionary<string, string[]>();
        if (!AccountRules.IsValidDisplayName(displayName)) return Results.ValidationProblem(new Dictionary<string, string[]>
            { ["displayName"] = ["Псевдоним должен содержать от 2 до 60 символов без управляющих знаков."] });
        if (avatarUrl is not null && !ValidHttps(avatarUrl)) errors["avatarUrl"] = ["Аватар должен быть абсолютной HTTPS-ссылкой без данных входа."];
        if (backgroundUrl is not null && !ValidHttps(backgroundUrl)) errors["backgroundUrl"] = ["Фон должен быть абсолютной HTTPS-ссылкой без данных входа."];
        if (themeColor is not null && !System.Text.RegularExpressions.Regex.IsMatch(themeColor, "^#[0-9a-f]{6}$", System.Text.RegularExpressions.RegexOptions.CultureInvariant))
            errors["themeColor"] = ["Цвет темы должен быть указан в формате #RRGGBB."];
        if (errors.Count > 0) return Results.ValidationProblem(errors);
        var profile = await db.PublicProfiles.SingleOrDefaultAsync(p => p.UserId == UserId(context.User), context.RequestAborted);
        if (profile is null) return Results.Unauthorized();
        profile.DisplayName = displayName;
        if (avatarUrl is not null) profile.AvatarUrl = avatarUrl;
        if (backgroundUrl is not null) profile.BackgroundUrl = backgroundUrl;
        if (themeColor is not null) profile.ThemeColor = themeColor;
        await db.SaveChangesAsync(context.RequestAborted);
        context.Response.Headers.CacheControl = "no-store";
        return Results.Ok(await Me(db, profile.UserId, context.RequestAborted));
    }

    private static async Task<IResult> GetComments(Guid userId, AppDbContext db, CancellationToken ct)
    {
        if (!await db.PublicProfiles.AsNoTracking().AnyAsync(profile => profile.UserId == userId, ct))
            return Results.NotFound(new { title = "Профиль не найден." });
        var comments = await db.ProfileComments.AsNoTracking().Where(comment => comment.ProfileUserId == userId)
            .OrderByDescending(comment => comment.CreatedAt).ThenByDescending(comment => comment.Id).Take(100)
            .Select(comment => new ProfileCommentResponse(comment.Id, comment.AuthorId, comment.Author.Profile.DisplayName,
                comment.Author.Profile.AvatarUrl, comment.Body, comment.CreatedAt)).ToListAsync(ct);
        return Results.Ok(comments);
    }

    private static async Task<IResult> AddComment(Guid userId, ProfileCommentRequest request, HttpContext context, AppDbContext db)
    {
        var body = request.Body?.Trim() ?? "";
        if (body.Length is < 1 or > 500 || body.Any(character => char.IsControl(character) && character is not '\r' and not '\n' and not '\t'))
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["body"] = ["Комментарий должен содержать от 1 до 500 символов без управляющих знаков."] });
        if (!await db.PublicProfiles.AsNoTracking().AnyAsync(profile => profile.UserId == userId, context.RequestAborted))
            return Results.NotFound(new { title = "Профиль не найден." });
        var authorId = UserId(context.User);
        var comment = new ProfileComment { Id = Guid.NewGuid(), ProfileUserId = userId, AuthorId = authorId,
            Body = body, CreatedAt = DateTimeOffset.UtcNow, Profile = null!, Author = null! };
        db.ProfileComments.Add(comment);
        await db.SaveChangesAsync(context.RequestAborted);
        var response = await db.ProfileComments.AsNoTracking().Where(item => item.Id == comment.Id)
            .Select(item => new ProfileCommentResponse(item.Id, item.AuthorId, item.Author.Profile.DisplayName,
                item.Author.Profile.AvatarUrl, item.Body, item.CreatedAt)).SingleAsync(context.RequestAborted);
        return Results.Created($"/api/profiles/{userId}/comments/{comment.Id}", response);
    }

    private static async Task<IResult> DeleteComment(Guid userId, Guid commentId, HttpContext context, AppDbContext db)
    {
        var comment = await db.ProfileComments.SingleOrDefaultAsync(item => item.Id == commentId && item.ProfileUserId == userId, context.RequestAborted);
        if (comment is null) return Results.NotFound();
        var actorId = UserId(context.User);
        var moderator = await db.UserRoles.AnyAsync(link => link.UserId == actorId && db.Roles.Any(role => role.Id == link.RoleId && role.NormalizedName == "MODERATOR"), context.RequestAborted);
        if (comment.AuthorId != actorId && comment.ProfileUserId != actorId && !moderator) return Results.Forbid();
        db.ProfileComments.Remove(comment);
        await db.SaveChangesAsync(context.RequestAborted);
        return Results.NoContent();
    }

    private static Guid UserId(ClaimsPrincipal user) => Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private static bool ValidHttps(string value) => value.Length == 0 || Uri.TryCreate(value, UriKind.Absolute, out var uri)
        && uri.Scheme == Uri.UriSchemeHttps && string.IsNullOrEmpty(uri.UserInfo);
    private static IResult DuplicateEmail() => Results.Problem(statusCode: 409, title: "Этот email уже зарегистрирован. Войди в аккаунт.");
    private static void LogRegistrationFailure(ILoggerFactory loggerFactory, string stage, Exception exception) =>
        loggerFactory.CreateLogger("SteamIRL.Api.Features.Accounts.Registration")
            .LogError("Registration failed during {Stage} with {ExceptionType}", stage, exception.GetType().Name);
    private static Task<MeResponse?> Me(AppDbContext db, Guid id, CancellationToken ct) => db.Users.AsNoTracking()
        .Where(user => user.Id == id).Select(user => new MeResponse(user.Id, user.Email!, user.Profile.DisplayName,
            user.Profile.AvatarUrl, user.Profile.BackgroundUrl, user.Profile.ThemeColor,
            db.UserRoles.Any(link => link.UserId == user.Id && db.Roles.Any(role => role.Id == link.RoleId && role.NormalizedName == "MODERATOR")))).SingleOrDefaultAsync(ct);
    private static readonly Lazy<string> DummyPasswordHash = new(() => new PasswordHasher<ApplicationUser>()
        .HashPassword(new ApplicationUser(), Guid.NewGuid().ToString("N")));
}

public sealed record RegisterRequest(string? Email, string? Password, string? DisplayName);
public sealed record LoginRequest(string? Email, string? Password);
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record UpdateProfileRequest(string? DisplayName, string? AvatarUrl, string? BackgroundUrl, string? ThemeColor);
public sealed record MeResponse(Guid Id, string Email, string DisplayName, string AvatarUrl, string BackgroundUrl, string ThemeColor, bool IsModerator = false);
public sealed record PublicProfileResponse(Guid Id, string DisplayName, string AvatarUrl, string BackgroundUrl, string ThemeColor);
public sealed record ProfileCommentRequest(string? Body);
public sealed record ProfileCommentResponse(Guid Id, Guid AuthorId, string AuthorName, string AuthorAvatarUrl, string Body, DateTimeOffset CreatedAt);
