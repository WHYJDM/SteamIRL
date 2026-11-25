using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SteamIRL.Api.Data;
using Xunit;

namespace SteamIRL.Api.IntegrationTests;

public sealed class LibraryTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static async Task<HttpResponseMessage> Send(HttpClient client, string path, HttpMethod method, object? body = null)
    {
        using var tokenResponse = await client.GetAsync("/api/auth/csrf");
        tokenResponse.EnsureSuccessStatusCode();
        using var token = JsonDocument.Parse(await tokenResponse.Content.ReadAsStringAsync());
        using var request = new HttpRequestMessage(method, path);
        request.Headers.Add("X-CSRF-TOKEN", token.RootElement.GetProperty("token").GetString());
        if (body is not null) request.Content = JsonContent.Create(body);
        return await client.SendAsync(request);
    }

    [Fact]
    public async Task Migration_backfills_existing_accounts_but_new_accounts_start_with_empty_library()
    {
        using var guest = factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await guest.GetAsync("/api/me/library")).StatusCode);

        using var browser = factory.CreateClient();
        using var registered = await Send(browser, "/api/auth/register", HttpMethod.Post, new
        {
            email = $"library-{Guid.NewGuid():N}@example.test",
            password = TestCredentials.Password,
            displayName = "Library Test Player"
        });
        Assert.Equal(HttpStatusCode.Created, registered.StatusCode);
        Assert.Empty((await browser.GetFromJsonAsync<LibraryItem[]>("/api/me/library"))!);

        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            await db.Database.MigrateAsync("20261111183414_DatabaseAssessmentArtifacts");
            await db.Database.MigrateAsync();
        }

        var library = (await browser.GetFromJsonAsync<LibraryItem[]>("/api/me/library"))!;
        Assert.Equal(new[] { "basketball", "volleyball" }, library.Select(item => item.Slug).Order().ToArray());
    }

    private sealed record LibraryItem(Guid Id, string Slug, string Name, string Description, DateTimeOffset AddedAt);
}
