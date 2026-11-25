using SteamIRL.Domain.Moderation;

namespace SteamIRL.Domain.UnitTests;

public sealed class ModerationRulesTests
{
    private static readonly Guid Activity = Guid.Parse("11111111-1111-4111-8111-111111111111");

    private static SubmissionFieldError Validate(
        string name = "Площадка",
        string address = "Адрес",
        decimal? latitude = 54.7m,
        decimal? longitude = 25.3m,
        string description = "",
        string source = "",
        string coordinateNote = "",
        string accessNotes = "",
        string evidence = "",
        Guid[]? activities = null) =>
        ModerationRules.ValidateSubmissionFields(name, address, latitude, longitude, description, source,
            coordinateNote, accessNotes, evidence, activities ?? [Activity]);

    [Fact]
    public void Valid_submission_fields_are_accepted() =>
        Assert.Equal(SubmissionFieldError.None, Validate(source: "https://example.test/source"));

    [Theory]
    [InlineData("A", "Адрес")]
    [InlineData("Площадка", "A")]
    [InlineData("Bad\nName", "Адрес")]
    public void Name_and_address_are_bounded_without_control_characters(string name, string address) =>
        Assert.Equal(SubmissionFieldError.NameOrAddress, Validate(name: name, address: address));

    [Theory]
    [InlineData(-91, 25)]
    [InlineData(91, 25)]
    [InlineData(54, -181)]
    [InlineData(54, 181)]
    public void Coordinates_use_world_bounds(double latitude, double longitude) =>
        Assert.Equal(SubmissionFieldError.Coordinates, Validate(latitude: (decimal)latitude, longitude: (decimal)longitude));

    [Fact]
    public void Missing_coordinate_is_rejected() =>
        Assert.Equal(SubmissionFieldError.Coordinates, Validate(latitude: null));

    [Theory]
    [InlineData("http://example.test")]
    [InlineData("https://user@example.test")]
    [InlineData("not-a-url")]
    public void Source_must_be_absolute_https_without_credentials(string source) =>
        Assert.Equal(SubmissionFieldError.Source, Validate(source: source));

    [Fact]
    public void Oversized_text_is_rejected() =>
        Assert.Equal(SubmissionFieldError.TextLength, Validate(description: new string('a', 4001)));

    [Fact]
    public void Activity_list_is_required_and_bounded()
    {
        Assert.Equal(SubmissionFieldError.Activities, Validate(activities: []));
        Assert.Equal(SubmissionFieldError.Activities, Validate(activities: Enumerable.Range(0, 21).Select(_ => Guid.NewGuid()).ToArray()));
    }

    [Theory]
    [InlineData("1234567890", true)]
    [InlineData("too short", false)]
    public void Correction_requires_meaningful_evidence(string evidence, bool expected) =>
        Assert.Equal(expected, ModerationRules.IsCorrectionEvidenceValid(evidence));

    [Fact]
    public void New_submission_cannot_supply_existing_revision()
    {
        Assert.True(ModerationRules.IsNewSubmissionRevisionValid(null));
        Assert.False(ModerationRules.IsNewSubmissionRevisionValid(1));
    }

    [Theory]
    [InlineData(ReportReason.Inaccurate, true, false, true)]
    [InlineData(ReportReason.Inaccurate, false, true, true)]
    [InlineData(ReportReason.Inaccurate, true, true, false)]
    [InlineData(ReportReason.Inaccurate, false, false, false)]
    [InlineData((ReportReason)0, true, false, false)]
    public void Report_requires_known_reason_and_exactly_one_target(ReportReason reason, bool location, bool session, bool expected) =>
        Assert.Equal(expected, ModerationRules.IsValidReport(reason, "details", location ? Guid.NewGuid() : null, session ? Guid.NewGuid() : null));

    [Fact]
    public void Report_details_are_bounded() =>
        Assert.False(ModerationRules.IsValidReport(ReportReason.Other, new string('a', 2001), Guid.NewGuid(), null));

    [Theory]
    [InlineData(ModerationAction.Approve, true)]
    [InlineData(ModerationAction.Reject, true)]
    [InlineData(ModerationAction.Resolve, false)]
    public void Submission_decisions_allow_only_submission_actions(ModerationAction action, bool expected) =>
        Assert.Equal(expected, ModerationRules.IsValidSubmissionDecision(action, "Достаточная причина"));

    [Theory]
    [InlineData(ModerationAction.Resolve, true)]
    [InlineData(ModerationAction.Dismiss, true)]
    [InlineData(ModerationAction.RemoveContent, true)]
    [InlineData(ModerationAction.Approve, false)]
    public void Report_decisions_allow_only_report_actions(ModerationAction action, bool expected) =>
        Assert.Equal(expected, ModerationRules.IsValidReportDecision(action, "Достаточная причина"));

    [Theory]
    [InlineData("1234567890", true)]
    [InlineData("short", false)]
    [InlineData(null, false)]
    public void Decision_reason_is_bounded(string? reason, bool expected) =>
        Assert.Equal(expected, ModerationRules.IsValidDecisionReason(reason));
}
