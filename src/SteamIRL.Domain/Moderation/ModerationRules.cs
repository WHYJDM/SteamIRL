namespace SteamIRL.Domain.Moderation;

public enum SubmissionKind { New, Correction }
public enum SubmissionState { Pending, Approved, Rejected }
public enum ReportReason { Inaccurate = 1, Spam, Abuse, AccessIssue, Safety, Other }
public enum ReportState { Open, Resolved, Dismissed }
public enum ModerationAction { Approve = 1, Reject, Resolve, Dismiss, RemoveContent }

public enum SubmissionFieldError
{
    None,
    NameOrAddress,
    Coordinates,
    TextLength,
    Source,
    Activities
}

public static class ModerationRules
{
    public static SubmissionFieldError ValidateSubmissionFields(
        string name,
        string address,
        decimal? latitude,
        decimal? longitude,
        string description,
        string source,
        string coordinateNote,
        string accessNotes,
        string evidence,
        Guid[]? activityIds)
    {
        if (name.Length is < 2 or > 200 || name.Any(char.IsControl)
            || address.Length is < 2 or > 300 || address.Any(char.IsControl))
            return SubmissionFieldError.NameOrAddress;
        if (latitude is null or < -90 or > 90 || longitude is null or < -180 or > 180)
            return SubmissionFieldError.Coordinates;
        if (description.Length > 4000 || coordinateNote.Length > 500 || accessNotes.Length > 2000
            || evidence.Length > 2000 || source.Length > 1000)
            return SubmissionFieldError.TextLength;
        if (source.Length > 0 && (!Uri.TryCreate(source, UriKind.Absolute, out var uri)
            || uri.Scheme != Uri.UriSchemeHttps || uri.UserInfo.Length > 0 || source.Any(char.IsControl)))
            return SubmissionFieldError.Source;
        if (activityIds is not { Length: >= 1 and <= 20 })
            return SubmissionFieldError.Activities;
        return SubmissionFieldError.None;
    }

    public static bool IsCorrectionEvidenceValid(string evidence) => evidence.Length >= 10;

    public static bool IsNewSubmissionRevisionValid(long? baseRevision) => baseRevision is null;

    public static bool IsValidReport(ReportReason reason, string? details, Guid? locationId, Guid? sessionId) =>
        Enum.IsDefined(reason) && locationId.HasValue != sessionId.HasValue && (details?.Trim().Length ?? 0) <= 2000;

    public static bool IsValidSubmissionDecision(ModerationAction action, string? reason) =>
        IsValidDecisionReason(reason) && action is ModerationAction.Approve or ModerationAction.Reject;

    public static bool IsValidReportDecision(ModerationAction action, string? reason) =>
        IsValidDecisionReason(reason) && action is ModerationAction.Resolve or ModerationAction.Dismiss or ModerationAction.RemoveContent;

    public static bool IsValidDecisionReason(string? reason) => reason?.Trim().Length is >= 10 and <= 1000;
}
