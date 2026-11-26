using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using SteamIRL.Api.Features.Accounts;
using SteamIRL.Api.Features.Moderation;
using SteamIRL.Api.Features.Storefront;
using Xunit;

namespace SteamIRL.Api.IntegrationTests;

public sealed class StoreEventTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static async Task<HttpResponseMessage> Send(HttpClient client, string path, HttpMethod method, object body)
    {
        using var token = JsonDocument.Parse(await client.GetStringAsync("/api/auth/csrf"));
        using var request = new HttpRequestMessage(method, path) { Content = JsonContent.Create(body) };
        request.Headers.Add("X-CSRF-TOKEN", token.RootElement.GetProperty("token").GetString());
        return await client.SendAsync(request);
    }

    private async Task<(HttpClient Client, Guid Id)> Player(bool moderator = false)
    {
        var client = factory.CreateClient();
        using var response = await Send(client, "/api/auth/register", HttpMethod.Post, new {
            email = $"store-event-{Guid.NewGuid():N}@example.test", password = TestCredentials.Password, displayName = "Synthetic Store Editor"
        });
        response.EnsureSuccessStatusCode();
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var id = json.RootElement.GetProperty("id").GetGuid();
        if (moderator) await ModeratorAccess.ChangeRole(factory.Services, id, true);
        return (client, id);
    }

    [Fact]
    public async Task Only_moderator_can_update_public_store_event_banner()
    {
        using var guest = factory.CreateClient();
        var original = await guest.GetFromJsonAsync<StoreEventResponse>("/api/store/event");
        Assert.NotNull(original);

        using var player = (await Player()).Client;
        var payload = new StoreEventImageUpdateRequest("https://example.test/event.jpg");
        Assert.Equal(HttpStatusCode.Forbidden, (await Send(player, "/api/moderation/store/event", HttpMethod.Patch, payload)).StatusCode);

        using var moderator = (await Player(moderator: true)).Client;
        Assert.Equal(HttpStatusCode.BadRequest, (await Send(moderator, "/api/moderation/store/event", HttpMethod.Patch, new StoreEventImageUpdateRequest("http://example.test/event.jpg"))).StatusCode);
        var updatedResponse = await Send(moderator, "/api/moderation/store/event", HttpMethod.Patch, payload);
        updatedResponse.EnsureSuccessStatusCode();
        var updated = await updatedResponse.Content.ReadFromJsonAsync<StoreEventResponse>();
        Assert.Equal(original.Title, updated!.Title); Assert.Equal(payload.ImageUrl, updated.ImageUrl);
        var visible = await guest.GetFromJsonAsync<StoreEventResponse>("/api/store/event");
        Assert.Equal(original.Title, visible!.Title); Assert.Equal(payload.ImageUrl, visible.ImageUrl);
    }
}
