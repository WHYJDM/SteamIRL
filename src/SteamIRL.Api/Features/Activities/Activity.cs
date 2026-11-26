using SteamIRL.Api.Features.Accounts;

namespace SteamIRL.Api.Features.Activities;

public sealed class Activity
{
    public Guid Id { get; set; }
    public required string Slug { get; set; }
    public required string Name { get; set; }
    public required string Description { get; set; }
    public string Category { get; set; } = "";
    public string BannerUrl { get; set; } = "";
    public string VideoUrl { get; set; } = "";
    public string PhotoUrlsJson { get; set; } = "[]";
    public Guid? CreatorId { get; set; }
    public ApplicationUser? Creator { get; set; }
    public bool IsRemoved { get; set; }
    public DateTimeOffset? RemovedAt { get; set; }
    public Guid? RemovedById { get; set; }
    public ApplicationUser? RemovedBy { get; set; }
    public string RemovalReason { get; set; } = "";
}
