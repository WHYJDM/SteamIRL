using System.ComponentModel.DataAnnotations;

namespace SteamIRL.Domain.Accounts;

public static class AccountRules
{
    public static bool IsValidEmail(string email) =>
        email.Length <= 254 && new EmailAddressAttribute().IsValid(email);

    public static bool IsValidDisplayName(string displayName) =>
        displayName.Length is >= 2 and <= 60 && !displayName.Any(char.IsControl);

    public static bool IsValidPassword(string? password) => password is { Length: >= 10 and <= 128 }
        && password.Any(c => c is >= 'A' and <= 'Z')
        && password.Any(c => c is >= 'a' and <= 'z')
        && password.Any(c => c is >= '0' and <= '9');

    public static bool IsLoginPayloadAcceptable(string email, string? password) =>
        email.Length <= 254 && password is { Length: <= 128 };
}
