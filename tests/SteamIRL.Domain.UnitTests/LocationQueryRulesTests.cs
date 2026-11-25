using SteamIRL.Domain.Locations;

namespace SteamIRL.Domain.UnitTests;

public sealed class LocationQueryRulesTests
{
    [Theory]
    [MemberData(nameof(BoundsCases))]
    public void Bounds_are_complete_ordered_and_in_geographic_ranges(
        decimal? minLat, decimal? maxLat, decimal? minLon, decimal? maxLon, BoundsValidation expected) =>
        Assert.Equal(expected, LocationQueryRules.ValidateBounds(minLat, maxLat, minLon, maxLon));

    public static TheoryData<decimal?, decimal?, decimal?, decimal?, BoundsValidation> BoundsCases => new()
    {
        { null, null, null, null, BoundsValidation.Valid },
        { 54m, 55m, 25m, 26m, BoundsValidation.Valid },
        { 54m, null, 25m, 26m, BoundsValidation.Incomplete },
        { -91m, 55m, 25m, 26m, BoundsValidation.Invalid },
        { 54m, 91m, 25m, 26m, BoundsValidation.Invalid },
        { 54m, 55m, -181m, 26m, BoundsValidation.Invalid },
        { 54m, 55m, 25m, 181m, BoundsValidation.Invalid },
        { 55m, 54m, 25m, 26m, BoundsValidation.Invalid },
        { 54m, 55m, 26m, 25m, BoundsValidation.Invalid }
    };
}
