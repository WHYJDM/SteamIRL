using SteamIRL.Domain.Accounts;

namespace SteamIRL.Domain.UnitTests;

public sealed class AccountRulesTests
{
    [Theory]
    [InlineData("player@example.test", true)]
    [InlineData("not-an-email", false)]
    [InlineData("", false)]
    public void Email_validation_matches_registration_contract(string email, bool expected) =>
        Assert.Equal(expected, AccountRules.IsValidEmail(email));

    [Fact]
    public void Email_longer_than_254_characters_is_rejected() =>
        Assert.False(AccountRules.IsValidEmail($"{new string('a', 244)}@example.test"));

    [Theory]
    [InlineData("Player", true)]
    [InlineData("A", false)]
    [InlineData("Valid\nName", false)]
    public void Display_name_validation_rejects_bounds_and_control_characters(string name, bool expected) =>
        Assert.Equal(expected, AccountRules.IsValidDisplayName(name));

    [Theory]
    [InlineData("SecurePass1", true)]
    [InlineData("shortA1", false)]
    [InlineData("lowercase1only", false)]
    [InlineData("UPPERCASE1ONLY", false)]
    [InlineData("NoDigitsHere", false)]
    [InlineData(null, false)]
    public void Password_requires_length_case_and_digit(string? password, bool expected) =>
        Assert.Equal(expected, AccountRules.IsValidPassword(password));

    [Theory]
    [InlineData("player@example.test", "anything", true)]
    [InlineData("player@example.test", null, false)]
    public void Login_payload_has_bounded_non_null_credentials(string email, string? password, bool expected) =>
        Assert.Equal(expected, AccountRules.IsLoginPayloadAcceptable(email, password));
}
