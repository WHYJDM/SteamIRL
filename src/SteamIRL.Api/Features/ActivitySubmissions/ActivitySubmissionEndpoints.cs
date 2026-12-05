using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.OutputCaching;
using SteamIRL.Api.Data;
using SteamIRL.Api.Features.Accounts;
using SteamIRL.Api.Features.Activities;
using SteamIRL.Api.Features.Sessions;
using SteamIRL.Domain.Moderation;

namespace SteamIRL.Api.Features.ActivitySubmissions;

public static partial class ActivitySubmissionEndpoints
{
    public static void MapActivitySubmissions(this IEndpointRouteBuilder endpoints)
    {
        var author = endpoints.MapGroup("/api/activity-submissions").RequireAuthorization().AddEndpointFilter<CsrfFilter>();
        author.MapPost("", Submit);
        endpoints.MapGet("/api/me/activity-submissions", Mine).RequireAuthorization();

        var moderator = endpoints.MapGroup("/api/moderation/activity-submissions").RequireAuthorization("Moderator").AddEndpointFilter<CsrfFilter>();
        moderator.MapGet("", Queue);
        moderator.MapPost("/{id:guid}/decision", Decide);
        var catalogue = endpoints.MapGroup("/api/moderation/activities").RequireAuthorization("Moderator").AddEndpointFilter<CsrfFilter>();
        catalogue.MapGet("", ModerationCatalogue);
        catalogue.MapPost("/{id:guid}/remove", RemoveActivity);
        catalogue.MapPost("/{id:guid}/restore", RestoreActivity);
        catalogue.MapPost("/{id:guid}/purge", PurgeActivity);
    }

    private static async Task<IResult> Submit(ActivitySubmissionRequest request, HttpContext context, AppDbContext db, SessionQueries clock, CancellationToken ct)
    {
        var name = request.Name?.Trim() ?? "";
        var slug = request.Slug?.Trim().ToLowerInvariant() ?? "";
        var category = request.Category?.Trim() ?? "";
        var description = request.Description?.Trim() ?? "";
        var banner = request.BannerUrl?.Trim() ?? "";
        var video = request.VideoUrl?.Trim() ?? "";
        var photos = (request.PhotoUrls ?? []).Select(value => value?.Trim() ?? "").Where(value => value.Length > 0).Distinct().ToArray();
        var errors = new Dictionary<string, string[]>();
        if (name.Length is < 3 or > 120) errors["name"] = ["Название должно содержать от 3 до 120 символов."];
        if (slug.Length is < 3 or > 80 || !SlugPattern().IsMatch(slug)) errors["slug"] = ["Идентификатор должен содержать 3–80 строчных латинских букв или дефисов."];
        if (category.Length is < 2 or > 80) errors["category"] = ["Укажи категорию длиной от 2 до 80 символов."];
        if (description.Length is < 20 or > 2000) errors["description"] = ["Описание должно содержать от 20 до 2000 символов."];
        if (!ValidHttps(banner, required: true)) errors["bannerUrl"] = ["Укажи абсолютную HTTPS-ссылку на баннер."];
        if (!ValidHttps(video, required: false)) errors["videoUrl"] = ["Видео должно быть абсолютной HTTPS-ссылкой."];
        if (photos.Length > 4 || photos.Any(value => !ValidHttps(value, required: true))) errors["photoUrls"] = ["Можно добавить до четырёх абсолютных HTTPS-ссылок на фотографии."];
        if (errors.Count > 0) return Results.ValidationProblem(errors);

        var userId = UserId(context.User);
        if (await db.Activities.AnyAsync(item => item.Slug == slug, ct)) return Conflict("Активность с таким идентификатором уже опубликована.");
        var existing = await db.ActivitySubmissions.AsNoTracking().Where(item => item.AuthorId == userId && item.Slug == slug && item.State == SubmissionState.Pending)
            .Select(item => (Guid?)item.Id).SingleOrDefaultAsync(ct);
        if (existing.HasValue) return Conflict("Такая заявка уже ожидает модерации.", existing.Value);
        var now = await clock.Now(ct);
        if (await db.ActivitySubmissions.CountAsync(item => item.AuthorId == userId && item.SubmittedAt > now.AddHours(-1), ct) >= 5)
            return Results.Problem(statusCode: 429, title: "Слишком много заявок. Попробуй позже.");

        var submission = new ActivitySubmission
        {
            Id = Guid.NewGuid(), AuthorId = userId, Name = name, Slug = slug, Category = category, Description = description,
            BannerUrl = banner, VideoUrl = video, PhotoUrlsJson = JsonSerializer.Serialize(photos), State = SubmissionState.Pending, SubmittedAt = now
        };
        db.ActivitySubmissions.Add(submission);
        await db.SaveChangesAsync(ct);
        var authorName = await db.PublicProfiles.Where(item => item.UserId == userId).Select(item => item.DisplayName).SingleAsync(ct);
        return Results.Created($"/api/activity-submissions/{submission.Id}", Map(submission, authorName));
    }

    private static async Task<IResult> Mine(HttpContext context, AppDbContext db, CancellationToken ct)
    {
        var userId = UserId(context.User);
        var items = await Query(db).Where(item => item.AuthorId == userId).OrderByDescending(item => item.SubmittedAt).Take(50).ToArrayAsync(ct);
        return Results.Ok(items.Select(item => Map(item, item.Author.Profile.DisplayName)));
    }

    private static async Task<IResult> Queue(SubmissionState state, AppDbContext db, CancellationToken ct)
    {
        var items = await Query(db).Where(item => item.State == state).OrderBy(item => item.SubmittedAt).Take(100).ToArrayAsync(ct);
        return Results.Ok(items.Select(item => Map(item, item.Author.Profile.DisplayName)));
    }

    private static async Task<IResult> Decide(Guid id, ActivitySubmissionDecisionRequest request, HttpContext context, AppDbContext db,
        SessionQueries clock, IOutputCacheStore cache, CancellationToken ct)
    {
        var reason = request.Reason?.Trim() ?? "";
        if (request.Action is not (ModerationAction.Approve or ModerationAction.Reject)) return Results.ValidationProblem(new Dictionary<string, string[]> { ["action"] = ["Выбери одобрение или отклонение."] });
        if (reason.Length is < 10 or > 1000) return Results.ValidationProblem(new Dictionary<string, string[]> { ["reason"] = ["Причина должна содержать от 10 до 1000 символов."] });
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var submission = await db.ActivitySubmissions.FromSqlInterpolated($"SELECT * FROM activity_submissions WHERE \"Id\"={id} FOR UPDATE").SingleOrDefaultAsync(ct);
        if (submission is null) return Results.NotFound();
        if (submission.State != SubmissionState.Pending) return Conflict("Заявка уже рассмотрена.");
        if (request.Action == ModerationAction.Approve && await db.Activities.AnyAsync(item => item.Slug == submission.Slug, ct)) return Conflict("Активность с таким идентификатором уже опубликована.");
        var now = await clock.Now(ct);
        if (request.Action == ModerationAction.Approve)
        {
            db.Activities.Add(new Activity
            {
                Id = Guid.NewGuid(), Slug = submission.Slug, Name = submission.Name, Description = submission.Description,
                Category = submission.Category, BannerUrl = submission.BannerUrl, VideoUrl = submission.VideoUrl,
                PhotoUrlsJson = submission.PhotoUrlsJson, CreatorId = submission.AuthorId
            });
            submission.State = SubmissionState.Approved;
        }
        else submission.State = SubmissionState.Rejected;
        db.ActivitySubmissionDecisions.Add(new ActivitySubmissionDecision
        {
            Id = Guid.NewGuid(), SubmissionId = submission.Id, ModeratorId = UserId(context.User), Action = request.Action, Reason = reason, DecidedAt = now
        });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        if (request.Action == ModerationAction.Approve) await EvictCatalogue(cache, ct);
        var item = await Query(db).SingleAsync(value => value.Id == id, ct);
        return Results.Ok(Map(item, item.Author.Profile.DisplayName));
    }

    private static async Task<IResult> ModerationCatalogue(AppDbContext db, CancellationToken ct)
    {
        var items = await db.Activities.AsNoTracking().OrderBy(item => item.IsRemoved).ThenBy(item => item.Name)
            .Select(item => new ModeratedActivityResponse(item.Id, item.Slug, item.Name, item.Description, item.BannerUrl,
                item.Creator == null ? null : item.Creator.Profile.DisplayName, item.IsRemoved, item.RemovedAt,
                item.RemovedBy == null ? null : item.RemovedBy.Profile.DisplayName, item.RemovalReason)).ToArrayAsync(ct);
        return Results.Ok(items);
    }

    private static async Task<IResult> RemoveActivity(Guid id, ActivityRemovalRequest request, HttpContext context, AppDbContext db,
        SessionQueries clock, IOutputCacheStore cache, CancellationToken ct)
    {
        var reason = request.Reason?.Trim() ?? "";
        if (reason.Length is < 10 or > 1000) return Results.ValidationProblem(new Dictionary<string, string[]> { ["reason"] = ["Причина должна содержать от 10 до 1000 символов."] });
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var item = await db.Activities.FromSqlInterpolated($"SELECT * FROM activities WHERE id={id} FOR UPDATE").SingleOrDefaultAsync(ct);
        if (item is null) return Results.NotFound();
        if (item.IsRemoved) return Results.Conflict(new { title = "Активность уже помечена удалённой." });
        var now = await clock.Now(ct);
        item.IsRemoved = true; item.RemovedAt = now; item.RemovedById = UserId(context.User); item.RemovalReason = reason;
        await db.Sessions.Where(session => session.ActivityId == id && session.CancelledAt == null && session.EndsAt > now)
            .ExecuteUpdateAsync(update => update.SetProperty(session => session.CancelledAt, now)
                .SetProperty(session => session.UpdatedAt, now)
                .SetProperty(session => session.CancellationReason, "Активность снята с публикации модератором."), ct);
        await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct);
        await EvictCatalogue(cache, ct);
        return Results.Ok(new { item.Id, item.Slug, item.IsRemoved, item.RemovedAt, item.RemovalReason });
    }

    private static async Task<IResult> RestoreActivity(Guid id, HttpContext context, AppDbContext db, SessionQueries clock,
        IOutputCacheStore cache, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var item = await db.Activities.FromSqlInterpolated($"SELECT * FROM activities WHERE id={id} FOR UPDATE").SingleOrDefaultAsync(ct);
        if (item is null) return Results.NotFound();
        if (!item.IsRemoved) return Results.Ok(new { item.Id, item.Slug, item.IsRemoved });
        _ = await clock.Now(ct);
        item.IsRemoved = false; item.RemovedAt = null; item.RemovedById = null; item.RemovalReason = "";
        await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct);
        await EvictCatalogue(cache, ct);
        return Results.Ok(new { item.Id, item.Slug, item.IsRemoved });
    }

    private static async Task<IResult> PurgeActivity(Guid id, ActivityPermanentDeletionRequest request, AppDbContext db,
        IOutputCacheStore cache, CancellationToken ct)
    {
        var reason = request.Reason?.Trim() ?? "";
        var errors = new Dictionary<string, string[]>();
        if (reason.Length is < 10 or > 1000) errors["reason"] = ["Причина должна содержать от 10 до 1000 символов."];
        if (errors.Count > 0) return Results.ValidationProblem(errors);

        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var item = await db.Activities.FromSqlInterpolated($"SELECT * FROM activities WHERE id={id} FOR UPDATE").SingleOrDefaultAsync(ct);
        if (item is null) return Results.NotFound();
        if (!item.IsRemoved) return Results.Conflict(new { title = "Сначала выполни мягкое удаление активности." });

        var preservedReports = await db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE content_reports AS report
            SET "LocationId" = session."LocationId", "SessionId" = NULL, "State" = 'Resolved'
            FROM sessions AS session
            WHERE report."SessionId" = session."Id" AND session."ActivityId" = {id}
            """, ct);
        var participations = await db.Participations
            .Where(participation => db.Sessions.Where(session => session.ActivityId == id).Select(session => session.Id).Contains(participation.SessionId))
            .ExecuteDeleteAsync(ct);
        var sessions = await db.Sessions.Where(session => session.ActivityId == id).ExecuteDeleteAsync(ct);
        var libraryEntries = await db.UserLibraryActivities.Where(entry => entry.ActivityId == id).ExecuteDeleteAsync(ct);
        var submissionLinks = await db.SubmissionActivities.Where(link => link.ActivityId == id).ExecuteDeleteAsync(ct);
        var locationLinks = await db.LocationActivities.Where(link => link.ActivityId == id).ExecuteDeleteAsync(ct);
        var deleted = await db.Activities.Where(activity => activity.Id == id).ExecuteDeleteAsync(ct);
        if (deleted != 1) return Results.Conflict(new { title = "Активность уже была полностью удалена." });
        await transaction.CommitAsync(ct);
        await EvictCatalogue(cache, ct);
        return Results.Ok(new { id, item.Slug, permanentlyDeleted = true, reason, sessions, participations, libraryEntries, submissionLinks, locationLinks, preservedReports });
    }

    private static ValueTask EvictCatalogue(IOutputCacheStore cache, CancellationToken ct) =>
        cache.EvictByTagAsync("public-catalogue", ct);

    private static IQueryable<ActivitySubmission> Query(AppDbContext db) => db.ActivitySubmissions.AsNoTracking()
        .Include(item => item.Author).ThenInclude(item => item.Profile)
        .Include(item => item.Decision).ThenInclude(item => item!.Moderator).ThenInclude(item => item.Profile);
    private static Guid UserId(ClaimsPrincipal user) => Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private static bool ValidHttps(string value, bool required) => value.Length == 0 ? !required : Uri.TryCreate(value, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps && string.IsNullOrEmpty(uri.UserInfo);
    private static IResult Conflict(string title, Guid? existingId = null) => Results.Problem(statusCode: 409, title: title, extensions: existingId.HasValue ? new Dictionary<string, object?> { ["existingSubmissionId"] = existingId } : null);
    private static ActivitySubmissionResponse Map(ActivitySubmission item, string authorName) => new(item.Id, item.Name, item.Slug, item.Category, item.Description,
        item.BannerUrl, item.VideoUrl, JsonSerializer.Deserialize<string[]>(item.PhotoUrlsJson) ?? [], item.State, authorName, item.SubmittedAt,
        item.Decision is null ? null : new(item.Decision.Action, item.Decision.Reason, item.Decision.DecidedAt, item.Decision.Moderator.Profile?.DisplayName ?? "Модератор"));

    [GeneratedRegex("^[a-z]+(?:-[a-z]+)*$", RegexOptions.CultureInvariant)]
    private static partial Regex SlugPattern();
}

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record ActivitySubmissionRequest(string? Name, string? Slug, string? Category, string? Description, string? BannerUrl, string? VideoUrl, string?[]? PhotoUrls);
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record ActivitySubmissionDecisionRequest(ModerationAction Action, string? Reason);
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record ActivityRemovalRequest(string? Reason);
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record ActivityPermanentDeletionRequest(string? Reason);
public sealed record ActivitySubmissionDecisionResponse(ModerationAction Action, string Reason, DateTimeOffset DecidedAt, string ModeratorName);
public sealed record ActivitySubmissionResponse(Guid Id, string Name, string Slug, string Category, string Description, string BannerUrl, string VideoUrl,
    string[] PhotoUrls, SubmissionState State, string AuthorName, DateTimeOffset SubmittedAt, ActivitySubmissionDecisionResponse? Decision);
public sealed record ModeratedActivityResponse(Guid Id, string Slug, string Name, string Description, string BannerUrl, string? CreatorName,
    bool IsRemoved, DateTimeOffset? RemovedAt, string? RemovedByName, string RemovalReason);
