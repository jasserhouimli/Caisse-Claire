using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using PosErp.Api.Controllers;
using PosErp.Domain.Identity;
using PosErp.Tests.Support;

namespace PosErp.Tests.Api;

[Collection(ApiCollection.Name)]
public sealed class LoginTests
{
    private readonly PosErpApiFactory _factory;

    public LoginTests(PosErpApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Login_avec_des_identifiants_valides_renvoie_un_jeton()
    {
        var user = await TestAccounts.CreateAsync(_factory, RoleNames.Admin);
        var client = _factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/auth/login",
            new { email = user.Email, password = TestAccounts.Password });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<LoginResponse>();
        Assert.NotNull(body);
        Assert.False(string.IsNullOrWhiteSpace(body.Token));
        Assert.Equal(user.Email, body.User.Email);
        Assert.Equal(user.FullName, body.User.FullName);
        Assert.Contains(RoleNames.Admin, body.User.Roles);
        Assert.True(body.ExpiresAt > DateTimeOffset.UtcNow);
    }

    [Fact]
    public async Task Le_jeton_porte_le_role_de_l_utilisateur()
    {
        var user = await TestAccounts.CreateAsync(_factory, RoleNames.Caissier);
        var client = _factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/auth/login",
            new { email = user.Email, password = TestAccounts.Password });
        var body = await response.Content.ReadFromJsonAsync<LoginResponse>();

        var principal = ValidateToken(body!.Token);

        Assert.True(principal.IsInRole(RoleNames.Caissier));
        Assert.False(principal.IsInRole(RoleNames.Admin));
    }

    [Fact]
    public async Task Login_avec_un_mot_de_passe_incorrect_est_refuse()
    {
        var user = await TestAccounts.CreateAsync(_factory, RoleNames.Admin);
        var client = _factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/auth/login",
            new { email = user.Email, password = "Mauvais!12345" });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Login_avec_un_utilisateur_inconnu_est_refuse()
    {
        var client = _factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/auth/login",
            new { email = $"inconnu-{Guid.NewGuid():N}@poserp.test", password = TestAccounts.Password });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    private ClaimsPrincipal ValidateToken(string token)
    {
        var configuration = _factory.Services.GetRequiredService<IConfiguration>();
        var parameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = configuration["Jwt:Issuer"],
            ValidateAudience = true,
            ValidAudience = configuration["Jwt:Audience"],
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(configuration["Jwt:Key"]!)),
            ValidateLifetime = true,
        };

        return new JwtSecurityTokenHandler().ValidateToken(token, parameters, out _);
    }
}
