using SteamIRL.Domain.Common;

namespace SteamIRL.Domain.UnitTests;

public sealed class RequestRulesTests
{
    [Theory]
    [InlineData("12345678", true)]
    [InlineData("1234567", false)]
    [InlineData("has space", false)]
    [InlineData("unicode-ключ", false)]
    public void Idempotency_key_is_bounded_printable_ascii(string key, bool expected) =>
        Assert.Equal(expected, RequestRules.IsValidIdempotencyKey(key));

    [Fact]
    public void Idempotency_key_longer_than_128_is_rejected() =>
        Assert.False(RequestRules.IsValidIdempotencyKey(new string('a', 129)));

    [Theory]
    [InlineData(1, 1, 50, true)]
    [InlineData(100000, 50, 50, true)]
    [InlineData(0, 20, 50, false)]
    [InlineData(100001, 20, 50, false)]
    [InlineData(1, 0, 50, false)]
    [InlineData(1, 51, 50, false)]
    public void Page_validation_applies_shared_limits(int page, int size, int maximum, bool expected) =>
        Assert.Equal(expected, RequestRules.IsValidPage(page, size, maximum));
}
