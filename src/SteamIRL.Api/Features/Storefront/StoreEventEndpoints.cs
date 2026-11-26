using System.Security.Claims;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using SteamIRL.Api.Data;
using SteamIRL.Api.Features.Accounts;
using SteamIRL.Api.Features.Sessions;

namespace SteamIRL.Api.Features.Storefront;

public static class StoreEventEndpoints
{
    public static void MapStoreEvent(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/api/store/event", Get);
        endpoints.MapPatch("/api/moderation/store/event", Update)
            .RequireAuthorization("Moderator").AddEndpointFilter<CsrfFilter>();
    }

    private static async Task<IResult> Get(AppDbContext db, CancellationToken ct)
    {
        var item = await db.StoreEvents.AsNoTracking().SingleAsync(value => value.Id == 1, ct);
        return Results.Ok(Map(item));
    }

    private static async Task<IResult> Update(StoreEventImageUpdateRequest request, HttpContext context, AppDbContext db, SessionQueries clock, CancellationToken ct)
    {
        var imageUrl = request.ImageUrl?.Trim() ?? "";
        var errors = new Dictionary<string, string[]>();
        if (imageUrl.Length > 0 && (!Uri.TryCreate(imageUrl, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps || !string.IsNullOrEmpty(uri.UserInfo)))
            errors["imageUrl"] = ["Укажи абсолютную HTTPS-ссылку на изображение без логина и пароля."];
        if (imageUrl.Length > 1000) errors["imageUrl"] = ["Ссылка на изображение не должна превышать 1000 символов."];
        if (errors.Count > 0) return Results.ValidationProblem(errors);

        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var item = await db.StoreEvents.FromSqlInterpolated($"SELECT * FROM store_events WHERE id={1} FOR UPDATE").SingleAsync(ct);
        item.ImageUrl = imageUrl;
        item.UpdatedAt = await clock.Now(ct);
        item.UpdatedById = Guid.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return Results.Ok(Map(item));
    }

    private static StoreEventResponse Map(StoreEvent item) => new(item.Kicker, item.Title, item.Description, item.ImageUrl, item.UpdatedAt);
}

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record StoreEventImageUpdateRequest(string? ImageUrl);
public sealed record StoreEventResponse(string Kicker, string Title, string Description, string ImageUrl, DateTimeOffset UpdatedAt);
