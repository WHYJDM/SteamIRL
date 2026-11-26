using SteamIRL.Api.Features.Accounts;
using SteamIRL.Domain.Moderation;

namespace SteamIRL.Api.Features.ActivitySubmissions;

public sealed class ActivitySubmission
{
    public Guid Id { get; set; }
    public Guid AuthorId { get; set; }
    public ApplicationUser Author { get; set; } = null!;
    public required string Name { get; set; }
    public required string Slug { get; set; }
    public required string Category { get; set; }
    public required string Description { get; set; }
    public required string BannerUrl { get; set; }
    public required string VideoUrl { get; set; }
    public required string PhotoUrlsJson { get; set; }
    public SubmissionState State { get; set; }
    public DateTimeOffset SubmittedAt { get; set; }
    public ActivitySubmissionDecision? Decision { get; set; }
}

public sealed class ActivitySubmissionDecision
{
    public Guid Id { get; set; }
    public Guid SubmissionId { get; set; }
    public ActivitySubmission Submission { get; set; } = null!;
    public Guid ModeratorId { get; set; }
    public ApplicationUser Moderator { get; set; } = null!;
    public ModerationAction Action { get; set; }
    public required string Reason { get; set; }
    public DateTimeOffset DecidedAt { get; set; }
}
