using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using SteamIRL.Api.Data;
using SteamIRL.Api.Features.Accounts;

namespace SteamIRL.Api.Features.Library;

public static class LibraryEndpoints
{
    public static void MapLibrary(this IEndpointRouteBuilder endpoints)
    {
        var library = endpoints.MapGroup("/api/me/library").RequireAuthorization().AddEndpointFilter<CsrfFilter>();
        library.MapGet("", async (ClaimsPrincipal principal, AppDbContext db, CancellationToken ct) =>
        {
            var userId = Guid.Parse(principal.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var activities = await db.UserLibraryActivities.AsNoTracking()
                .Where(entry => entry.UserId == userId && !entry.Activity.IsRemoved)
                .OrderBy(entry => entry.Activity.Name)
                .Select(entry => new LibraryActivityResponse(entry.Activity.Id, entry.Activity.Slug,
                    entry.Activity.Name, entry.Activity.Description, entry.Activity.BannerUrl, entry.AddedAt))
                .ToListAsync(ct);
            return Results.Ok(activities);
        }).WithName("GetMyLibrary");

        library.MapPost("/{activityId:guid}", async (Guid activityId, ClaimsPrincipal principal, AppDbContext db, CancellationToken ct) =>
        {
            var activity = await db.Activities.AsNoTracking().Where(item => item.Id == activityId && !item.IsRemoved)
                .Select(item => new { item.Id, item.Slug, item.Name, item.Description, item.BannerUrl }).SingleOrDefaultAsync(ct);
            if (activity is null) return Results.NotFound(new { title = "Активность не найдена." });

            var userId = Guid.Parse(principal.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var addedAt = DateTimeOffset.UtcNow;
            var inserted = await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO user_library_activities (user_id, activity_id, added_at)
                VALUES ({userId}, {activityId}, {addedAt})
                ON CONFLICT (user_id, activity_id) DO NOTHING
                """, ct);
            var storedAt = await db.UserLibraryActivities.AsNoTracking()
                .Where(entry => entry.UserId == userId && entry.ActivityId == activityId)
                .Select(entry => entry.AddedAt).SingleAsync(ct);
            var response = new LibraryActivityResponse(activity.Id, activity.Slug, activity.Name, activity.Description, activity.BannerUrl, storedAt);
            return inserted == 1 ? Results.Created($"/api/me/library/{activityId}", response) : Results.Ok(response);
        }).WithName("AddToMyLibrary");
    }

}

public sealed record LibraryActivityResponse(Guid Id, string Slug, string Name, string Description, string BannerUrl, DateTimeOffset AddedAt);
