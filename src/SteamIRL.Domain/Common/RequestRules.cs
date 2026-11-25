namespace SteamIRL.Domain.Common;

public static class RequestRules
{
    public static bool IsValidIdempotencyKey(string key) =>
        key.Length is >= 8 and <= 128 && key.All(c => c is >= (char)33 and <= (char)126);

    public static bool IsValidPage(int page, int pageSize, int maximumPageSize) =>
        page is >= 1 and <= 100000 && pageSize >= 1 && pageSize <= maximumPageSize;
}
