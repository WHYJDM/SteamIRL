namespace SteamIRL.Domain.Locations;

public enum BoundsValidation { Valid, Incomplete, Invalid }

public static class LocationQueryRules
{
    public static BoundsValidation ValidateBounds(decimal? minLatitude, decimal? maxLatitude, decimal? minLongitude, decimal? maxLongitude)
    {
        var bounds = new[] { minLatitude, maxLatitude, minLongitude, maxLongitude };
        if (bounds.All(value => !value.HasValue)) return BoundsValidation.Valid;
        if (bounds.Any(value => !value.HasValue)) return BoundsValidation.Incomplete;
        if (minLatitude is < -90 or > 90 || maxLatitude is < -90 or > 90
            || minLongitude is < -180 or > 180 || maxLongitude is < -180 or > 180
            || minLatitude > maxLatitude || minLongitude > maxLongitude)
            return BoundsValidation.Invalid;
        return BoundsValidation.Valid;
    }
}
