using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.OutputCaching;
using SteamIRL.Api.Data;
using SteamIRL.Domain.Moderation;

namespace SteamIRL.Api.Features.Activities;

public static class ActivityEndpoints
{
    public static void MapActivities(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/api/activities", async (AppDbContext db, CancellationToken cancellationToken) =>
        {
            var activities = await db.Activities.AsNoTracking().Where(activity => !activity.IsRemoved)
                .OrderBy(activity => activity.Slug)
                .Include(activity => activity.Creator).ThenInclude(creator => creator!.Profile)
                .ToListAsync(cancellationToken);
            var publicationTimes = await db.ActivitySubmissionDecisions.AsNoTracking()
                .Where(decision => decision.Action == ModerationAction.Approve)
                .Select(decision => new { decision.Submission.Slug, decision.DecidedAt })
                .ToDictionaryAsync(item => item.Slug, item => (DateTimeOffset?)item.DecidedAt, cancellationToken);
            return Results.Ok(activities.Select(activity => new ActivityResponse(activity.Id, activity.Slug, activity.Name,
                activity.Description, activity.Category, activity.BannerUrl, activity.VideoUrl, JsonSerializer.Deserialize<string[]>(activity.PhotoUrlsJson) ?? [],
                activity.CreatorId, activity.Creator?.Profile.DisplayName, publicationTimes.GetValueOrDefault(activity.Slug))));
        })
            .WithName("GetActivities")
            .CacheOutput("PublicCatalogue");
    }
}

public sealed record ActivityResponse(Guid Id, string Slug, string Name, string Description, string Category, string BannerUrl, string VideoUrl,
    string[] PhotoUrls, Guid? CreatorId, string? CreatorName, DateTimeOffset? PublishedAt);
