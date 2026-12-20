using System.Net;
using PosErp.Tests.Support;

namespace PosErp.Tests.Api;

[Collection(ApiCollection.Name)]
public sealed class CorsTests
{
    private readonly PosErpApiFactory _factory;

    public CorsTests(PosErpApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Le_frontend_local_est_autorise_en_preflight()
    {
        var response = await SendPreflightAsync("http://localhost:5173");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(
            "http://localhost:5173",
            Assert.Single(response.Headers.GetValues("Access-Control-Allow-Origin")));
        var allowHeaders = string.Join(",", response.Headers.GetValues("Access-Control-Allow-Headers"));
        Assert.Contains("authorization", allowHeaders, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Une_origine_inconnue_n_est_pas_autorisee()
    {
        var response = await SendPreflightAsync("http://eviltest.example");

        Assert.False(response.Headers.Contains("Access-Control-Allow-Origin"));
    }

    private async Task<HttpResponseMessage> SendPreflightAsync(string origin)
    {
        using var request = new HttpRequestMessage(HttpMethod.Options, "/api/auth/login");
        request.Headers.Add("Origin", origin);
        request.Headers.Add("Access-Control-Request-Method", "POST");
        request.Headers.Add("Access-Control-Request-Headers", "content-type,authorization");
        return await _factory.CreateClient().SendAsync(request);
    }
}
