using SteamIRL.Api.Features.Accounts;

namespace SteamIRL.Api.Features.Storefront;

public sealed class StoreEvent
{
    public int Id { get; set; }
    public required string Kicker { get; set; }
    public required string Title { get; set; }
    public required string Description { get; set; }
    public required string ImageUrl { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public Guid? UpdatedById { get; set; }
    public ApplicationUser? UpdatedBy { get; set; }
}
