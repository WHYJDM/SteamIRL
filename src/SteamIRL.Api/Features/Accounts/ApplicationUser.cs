using Microsoft.AspNetCore.Identity;
using SteamIRL.Api.Features.Library;

namespace SteamIRL.Api.Features.Accounts;

public sealed class ApplicationUser : IdentityUser<Guid>
{
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public PublicProfile Profile { get; set; } = null!;
    public List<UserLibraryActivity> Library { get; set; } = [];
}

public sealed class PublicProfile
{
    public Guid UserId { get; set; }
    public required string DisplayName { get; set; }
    public string AvatarUrl { get; set; } = "";
    public string BackgroundUrl { get; set; } = "";
    public string ThemeColor { get; set; } = "#d5f37c";
}
