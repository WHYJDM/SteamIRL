namespace SteamIRL.Api.Features.Accounts;

public sealed class ProfileComment
{
    public Guid Id { get; set; }
    public Guid ProfileUserId { get; set; }
    public Guid AuthorId { get; set; }
    public required string Body { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public required PublicProfile Profile { get; set; }
    public required ApplicationUser Author { get; set; }
}
