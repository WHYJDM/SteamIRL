using SteamIRL.Domain.Sessions;
using Xunit;

namespace SteamIRL.Domain.UnitTests;

public sealed class SessionRulesTests
{
    private static readonly DateTimeOffset Now = new(2026, 11, 22, 12, 0, 0, TimeSpan.Zero);

    [Theory]
    [InlineData(SessionKind.Planned, SkillLevel.Beginner, EquipmentStatus.NotSpecified, 1, true)]
    [InlineData(SessionKind.Immediate, SkillLevel.Advanced, EquipmentStatus.BallNeeded, 30, true)]
    [InlineData((SessionKind)0, SkillLevel.Beginner, EquipmentStatus.NotSpecified, 1, false)]
    [InlineData(SessionKind.Planned, (SkillLevel)0, EquipmentStatus.NotSpecified, 1, false)]
    [InlineData(SessionKind.Planned, SkillLevel.Beginner, (EquipmentStatus)99, 1, false)]
    [InlineData(SessionKind.Planned, SkillLevel.Beginner, EquipmentStatus.NotSpecified, 0, false)]
    [InlineData(SessionKind.Planned, SkillLevel.Beginner, EquipmentStatus.NotSpecified, 31, false)]
    public void Fields_are_validated(SessionKind kind, SkillLevel level, EquipmentStatus equipment, int capacity, bool expected) =>
        Assert.Equal(expected, SessionRules.HasValidFields(kind, level, equipment, capacity));

    [Theory]
    [InlineData("volleyball", EquipmentStatus.BallAvailable, true)]
    [InlineData("basketball", EquipmentStatus.BallNeeded, true)]
    [InlineData("football", EquipmentStatus.BallAvailable, true)]
    [InlineData("running", EquipmentStatus.NotSpecified, true)]
    [InlineData("running", EquipmentStatus.BallNeeded, false)]
    [InlineData("Volleyball", EquipmentStatus.BallNeeded, false)]
    public void Equipment_depends_on_activity(string slug, EquipmentStatus equipment, bool expected) =>
        Assert.Equal(expected, SessionRules.SupportsEquipment(slug, equipment));

    [Fact]
    public void Planned_schedule_is_normalized_to_utc()
    {
        var start = Now.AddHours(2).ToOffset(TimeSpan.FromHours(2));
        var end = start.AddHours(1);

        var valid = SessionRules.TryResolveSchedule(SessionKind.Planned, start, end, null, Now, out var schedule);

        Assert.True(valid);
        Assert.Equal(start.ToUniversalTime(), schedule.StartsAt);
        Assert.Equal(end.ToUniversalTime(), schedule.EndsAt);
    }

    [Theory]
    [MemberData(nameof(InvalidPlannedSchedules))]
    public void Invalid_planned_schedule_is_rejected(DateTimeOffset? start, DateTimeOffset? end, int? duration) =>
        Assert.False(SessionRules.TryResolveSchedule(SessionKind.Planned, start, end, duration, Now, out _));

    public static TheoryData<DateTimeOffset?, DateTimeOffset?, int?> InvalidPlannedSchedules => new()
    {
        { null, Now.AddHours(2), null },
        { Now.AddHours(1), null, null },
        { Now, Now.AddHours(1), null },
        { Now.AddHours(2), Now.AddHours(1), null },
        { Now.AddHours(1), Now.AddHours(2), 60 }
    };

    [Theory]
    [InlineData(null, 60)]
    [InlineData(15, 15)]
    [InlineData(240, 240)]
    public void Immediate_schedule_uses_server_time(int? duration, int expectedMinutes)
    {
        var valid = SessionRules.TryResolveSchedule(SessionKind.Immediate, null, null, duration, Now, out var schedule);

        Assert.True(valid);
        Assert.Equal(Now, schedule.StartsAt);
        Assert.Equal(Now.AddMinutes(expectedMinutes), schedule.EndsAt);
    }

    [Theory]
    [InlineData(14)]
    [InlineData(241)]
    public void Immediate_duration_outside_bounds_is_rejected(int duration) =>
        Assert.False(SessionRules.TryResolveSchedule(SessionKind.Immediate, null, null, duration, Now, out _));

    [Fact]
    public void Immediate_schedule_rejects_client_timestamps() =>
        Assert.False(SessionRules.TryResolveSchedule(SessionKind.Immediate, Now, null, 60, Now, out _));

    [Fact]
    public void Unknown_kind_is_rejected_by_schedule_rule() =>
        Assert.False(SessionRules.TryResolveSchedule((SessionKind)99, null, null, 60, Now, out _));

    [Theory]
    [InlineData(1, 0, true)]
    [InlineData(2, 2, true)]
    [InlineData(1, 2, false)]
    [InlineData(0, 0, false)]
    [InlineData(31, 0, false)]
    public void Capacity_cannot_drop_below_active_participants(int capacity, int participants, bool expected) =>
        Assert.Equal(expected, SessionRules.IsCapacityValid(capacity, participants));

    [Theory]
    [InlineData(true, -1, true)]
    [InlineData(false, 0, true)]
    [InlineData(false, 1, false)]
    public void Closed_session_is_cancelled_or_expired(bool cancelled, int hoursUntilEnd, bool expected) =>
        Assert.Equal(expected, SessionRules.IsClosed(cancelled ? Now : null, Now.AddHours(hoursUntilEnd), Now));
}
