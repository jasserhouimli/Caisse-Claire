using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using PosErp.Api.Controllers;
using PosErp.Domain.Identity;
using PosErp.Infrastructure.Data.Identity;
using PosErp.Tests.Support;

namespace PosErp.Tests.Api;

[Collection(ApiCollection.Name)]
public sealed class LoginTests
{
    private const string Password = "Admin!12345";

    private readonly PosErpApiFactory _factory;

    public LoginTests(PosErpApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Login_avec_des_identifiants_valides_renvoie_un_jeton()
    {
        var email = await CreateUserAsync(RoleNames.Admin);
        var client = _factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password = Password });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<LoginResponse>();
        Assert.NotNull(body);
        Assert.False(string.IsNullOrWhiteSpace(body.Token));
        Assert.Equal(email, body.User.Email);
        Assert.Contains(RoleNames.Admin, body.User.Roles);
        Assert.True(body.ExpiresAt > DateTimeOffset.UtcNow);
    }

    [Fact]
    public async Task Le_jeton_porte_le_role_de_l_utilisateur()
    {
        var email = await CreateUserAsync(RoleNames.Caissier);
        var client = _factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password = Password });
        var body = await response.Content.ReadFromJsonAsync<LoginResponse>();

        var principal = ValidateToken(body!.Token);

        Assert.True(principal.IsInRole(RoleNames.Caissier));
        Assert.False(principal.IsInRole(RoleNames.Admin));
    }

    [Fact]
    public async Task Login_avec_un_mot_de_passe_incorrect_est_refuse()
    {
        var email = await CreateUserAsync(RoleNames.Admin);
        var client = _factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password = "Mauvais!12345" });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Login_avec_un_utilisateur_inconnu_est_refuse()
    {
        var client = _factory.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/auth/login",
            new { email = $"inconnu-{Guid.NewGuid():N}@poserp.test", password = Password });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    private async Task<string> CreateUserAsync(string role)
    {
        var email = $"{role.ToLowerInvariant()}-{Guid.NewGuid():N}@poserp.test";

        using var scope = _factory.Services.CreateScope();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<AppRole>>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();

        if (!await roleManager.RoleExistsAsync(role))
        {
            var roleResult = await roleManager.CreateAsync(new AppRole { Name = role });
            Assert.True(roleResult.Succeeded, Describe(roleResult));
        }

        var user = new AppUser { UserName = email, Email = email };
        var userResult = await userManager.CreateAsync(user, Password);
        Assert.True(userResult.Succeeded, Describe(userResult));

        var assignment = await userManager.AddToRoleAsync(user, role);
        Assert.True(assignment.Succeeded, Describe(assignment));

        return email;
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

    private static string Describe(IdentityResult result) =>
        string.Join(", ", result.Errors.Select(error => $"{error.Code}: {error.Description}"));
}
