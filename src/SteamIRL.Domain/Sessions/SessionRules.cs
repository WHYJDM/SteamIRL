namespace SteamIRL.Domain.Sessions;

public enum SessionKind { Planned = 1, Immediate = 2 }
public enum SkillLevel { Beginner = 1, Intermediate = 2, Advanced = 3 }
public enum EquipmentStatus { NotSpecified, BallAvailable, BallNeeded }

public readonly record struct SessionSchedule(DateTimeOffset StartsAt, DateTimeOffset EndsAt);

public static class SessionRules
{
    private static readonly HashSet<string> EquipmentActivities =
        new(StringComparer.Ordinal) { "volleyball", "basketball", "football" };

    public static bool HasValidFields(SessionKind kind, SkillLevel level, EquipmentStatus equipment, int capacity) =>
        Enum.IsDefined(kind) && Enum.IsDefined(level) && Enum.IsDefined(equipment) && capacity is >= 1 and <= 30;

    public static bool SupportsEquipment(string activitySlug, EquipmentStatus equipment) =>
        equipment == EquipmentStatus.NotSpecified || EquipmentActivities.Contains(activitySlug);

    public static bool TryResolveSchedule(
        SessionKind kind,
        DateTimeOffset? startsAt,
        DateTimeOffset? endsAt,
        int? durationMinutes,
        DateTimeOffset now,
        out SessionSchedule schedule)
    {
        schedule = default;
        if (kind == SessionKind.Planned)
        {
            if (startsAt is null || endsAt is null || startsAt <= now || endsAt <= startsAt || durationMinutes is not null)
                return false;

            schedule = new SessionSchedule(startsAt.Value.ToUniversalTime(), endsAt.Value.ToUniversalTime());
            return true;
        }

        if (kind != SessionKind.Immediate || startsAt is not null || endsAt is not null ||
            (durationMinutes ?? 60) is < 15 or > 240)
            return false;

        schedule = new SessionSchedule(now, now.AddMinutes(durationMinutes ?? 60));
        return true;
    }

    public static bool IsCapacityValid(int capacity, int activeParticipants) =>
        capacity is >= 1 and <= 30 && capacity >= activeParticipants;

    public static bool IsClosed(DateTimeOffset? cancelledAt, DateTimeOffset endsAt, DateTimeOffset now) =>
        cancelledAt is not null || endsAt <= now;
}
