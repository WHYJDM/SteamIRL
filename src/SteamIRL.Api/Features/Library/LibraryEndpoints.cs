using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using SteamIRL.Api.Data;

namespace SteamIRL.Api.Features.Library;

public static class LibraryEndpoints
{
    public static void MapLibrary(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/api/me/library", async (ClaimsPrincipal principal, AppDbContext db, CancellationToken ct) =>
        {
            var userId = Guid.Parse(principal.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var activities = await db.UserLibraryActivities.AsNoTracking()
                .Where(entry => entry.UserId == userId)
                .OrderBy(entry => entry.Activity.Name)
                .Select(entry => new LibraryActivityResponse(entry.Activity.Id, entry.Activity.Slug,
                    entry.Activity.Name, entry.Activity.Description, entry.AddedAt))
                .ToListAsync(ct);
            return Results.Ok(activities);
        }).RequireAuthorization().WithName("GetMyLibrary");
    }

}

public sealed record LibraryActivityResponse(Guid Id, string Slug, string Name, string Description, DateTimeOffset AddedAt);
