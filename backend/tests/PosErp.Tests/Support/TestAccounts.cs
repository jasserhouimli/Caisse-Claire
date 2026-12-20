using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using PosErp.Api.Controllers;
using PosErp.Infrastructure.Data.Identity;

namespace PosErp.Tests.Support;

internal static class TestAccounts
{
    public const string Password = "Admin!12345";

    public static async Task<AppUser> CreateAsync(
        PosErpApiFactory factory,
        string role,
        bool isActive = true)
    {
        var email = $"{role.ToLowerInvariant()}-{Guid.NewGuid():N}@poserp.test";

        using var scope = factory.Services.CreateScope();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<AppRole>>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();

        if (!await roleManager.RoleExistsAsync(role))
        {
            var roleResult = await roleManager.CreateAsync(new AppRole { Name = role });
            Assert.True(roleResult.Succeeded, Describe(roleResult));
        }

        var user = new AppUser
        {
            UserName = email,
            Email = email,
            FullName = "Utilisateur de test",
            IsActive = isActive,
        };
        var userResult = await userManager.CreateAsync(user, Password);
        Assert.True(userResult.Succeeded, Describe(userResult));

        var assignment = await userManager.AddToRoleAsync(user, role);
        Assert.True(assignment.Succeeded, Describe(assignment));

        return user;
    }

    public static async Task<string> LoginAsync(
        PosErpApiFactory factory,
        AppUser user,
        string password = Password)
    {
        var client = factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login", new { email = user.Email, password });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<LoginResponse>();
        return body!.Token;
    }

    public static HttpClient CreateClient(PosErpApiFactory factory, string token)
    {
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    public static async Task SetActiveAsync(PosErpApiFactory factory, AppUser user, bool isActive)
    {
        using var scope = factory.Services.CreateScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
        var tracked = await userManager.FindByIdAsync(user.Id.ToString());
        Assert.NotNull(tracked);
        tracked.IsActive = isActive;
        var result = await userManager.UpdateAsync(tracked);
        Assert.True(result.Succeeded, Describe(result));
    }

    public static string Describe(IdentityResult result) =>
        string.Join(", ", result.Errors.Select(error => $"{error.Code}: {error.Description}"));
}
