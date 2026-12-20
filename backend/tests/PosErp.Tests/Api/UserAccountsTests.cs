using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using PosErp.Api.Controllers;
using PosErp.Domain.Identity;
using PosErp.Infrastructure.Data.Identity;
using PosErp.Tests.Support;

namespace PosErp.Tests.Api;

[Collection(ApiCollection.Name)]
public sealed class UserAccountsTests
{
    private const string NewPassword = "Caisse!12345";

    private readonly PosErpApiFactory _factory;

    public UserAccountsTests(PosErpApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Un_admin_cree_un_compte_qui_peut_se_connecter()
    {
        var adminToken = await AdminTokenAsync();
        var client = TestAccounts.CreateClient(_factory, adminToken);
        var email = NewEmail("amina");

        var response = await client.PostAsJsonAsync("/api/users", new
        {
            email,
            fullName = "Amina Caissière",
            password = NewPassword,
            role = RoleNames.Caissier,
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<AccountDto>();
        Assert.NotNull(body);
        Assert.NotEqual(Guid.Empty, body.Id);
        Assert.Equal(email, body.Email);
        Assert.Equal("Amina Caissière", body.FullName);
        Assert.Equal([RoleNames.Caissier], body.Roles);
        Assert.True(body.IsActive);

        var login = await _factory.CreateClient().PostAsJsonAsync(
            "/api/auth/login",
            new { email, password = NewPassword });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        var loginBody = await login.Content.ReadFromJsonAsync<LoginResponse>();
        Assert.Contains(RoleNames.Caissier, loginBody!.User.Roles);
        Assert.Equal("Amina Caissière", loginBody.User.FullName);
    }

    [Fact]
    public async Task La_creation_sans_jeton_est_refusee()
    {
        var response = await _factory.CreateClient().PostAsJsonAsync("/api/users", ValidCreateRequest());

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task La_creation_par_un_caissier_est_refusee()
    {
        var cashier = await TestAccounts.CreateAsync(_factory, RoleNames.Caissier);
        var token = await TestAccounts.LoginAsync(_factory, cashier);
        var client = TestAccounts.CreateClient(_factory, token);

        var response = await client.PostAsJsonAsync("/api/users", ValidCreateRequest());

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task La_creation_avec_un_email_deja_utilise_est_refusee()
    {
        var adminToken = await AdminTokenAsync();
        var client = TestAccounts.CreateClient(_factory, adminToken);
        var request = ValidCreateRequest();

        var first = await client.PostAsJsonAsync("/api/users", request);
        var second = await client.PostAsJsonAsync("/api/users", request);

        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
    }

    [Fact]
    public async Task La_creation_sans_role_cree_un_caissier_par_defaut()
    {
        var adminToken = await AdminTokenAsync();
        var client = TestAccounts.CreateClient(_factory, adminToken);
        var email = NewEmail("defaut");

        var response = await client.PostAsJsonAsync("/api/users", new
        {
            email,
            fullName = "Caissier par défaut",
            password = NewPassword,
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<AccountDto>();
        Assert.Equal([RoleNames.Caissier], body!.Roles);

        var login = await _factory.CreateClient().PostAsJsonAsync(
            "/api/auth/login",
            new { email, password = NewPassword });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        var loginBody = await login.Content.ReadFromJsonAsync<LoginResponse>();
        Assert.Contains(RoleNames.Caissier, loginBody!.User.Roles);
    }

    [Fact]
    public async Task La_creation_avec_un_role_inconnu_est_refusee()
    {
        var adminToken = await AdminTokenAsync();
        var client = TestAccounts.CreateClient(_factory, adminToken);
        var email = NewEmail("inconnu");

        var response = await client.PostAsJsonAsync("/api/users", new
        {
            email,
            fullName = "Rôle inconnu",
            password = NewPassword,
            role = "Gérant",
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Null(await FindUserAsync(email));
    }

    [Fact]
    public async Task La_creation_avec_un_mot_de_passe_trop_faible_est_refusee()
    {
        var adminToken = await AdminTokenAsync();
        var client = TestAccounts.CreateClient(_factory, adminToken);
        var email = NewEmail("faible");

        var response = await client.PostAsJsonAsync("/api/users", new
        {
            email,
            fullName = "Mot de passe faible",
            password = "faible",
            role = RoleNames.Caissier,
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Null(await FindUserAsync(email));
    }

    [Fact]
    public async Task Un_compte_desactive_ne_peut_plus_se_connecter()
    {
        var adminToken = await AdminTokenAsync();
        var adminClient = TestAccounts.CreateClient(_factory, adminToken);
        var created = await CreateAccountAsync(adminClient, RoleNames.Caissier);
        var loginBody = new { email = created.Email, password = NewPassword };

        var deactivate = await adminClient.PatchAsJsonAsync(
            $"/api/users/{created.Id}/status",
            new { isActive = false });

        Assert.Equal(HttpStatusCode.OK, deactivate.StatusCode);
        var deactivated = await deactivate.Content.ReadFromJsonAsync<AccountDto>();
        Assert.False(deactivated!.IsActive);
        Assert.Equal(
            HttpStatusCode.Unauthorized,
            (await _factory.CreateClient().PostAsJsonAsync("/api/auth/login", loginBody)).StatusCode);

        var reactivate = await adminClient.PatchAsJsonAsync(
            $"/api/users/{created.Id}/status",
            new { isActive = true });

        Assert.Equal(HttpStatusCode.OK, reactivate.StatusCode);
        Assert.Equal(
            HttpStatusCode.OK,
            (await _factory.CreateClient().PostAsJsonAsync("/api/auth/login", loginBody)).StatusCode);
    }

    [Fact]
    public async Task Un_statut_sans_isActive_est_refuse()
    {
        var adminToken = await AdminTokenAsync();
        var adminClient = TestAccounts.CreateClient(_factory, adminToken);
        var created = await CreateAccountAsync(adminClient, RoleNames.Caissier);

        var response = await adminClient.PatchAsJsonAsync($"/api/users/{created.Id}/status", new { });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var unchanged = await FindUserAsync(created.Email);
        Assert.NotNull(unchanged);
        Assert.True(unchanged.IsActive);
    }

    [Fact]
    public async Task Un_admin_ne_peut_pas_desactiver_son_propre_compte()
    {
        var admin = await TestAccounts.CreateAsync(_factory, RoleNames.Admin);
        var token = await TestAccounts.LoginAsync(_factory, admin);
        var client = TestAccounts.CreateClient(_factory, token);

        var response = await client.PatchAsJsonAsync(
            $"/api/users/{admin.Id}/status",
            new { isActive = false });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var stillActive = await FindUserAsync(admin.Email!);
        Assert.NotNull(stillActive);
        Assert.True(stillActive.IsActive);
    }

    [Fact]
    public async Task Le_dernier_admin_actif_ne_peut_pas_etre_desactive()
    {
        var actor = await TestAccounts.CreateAsync(_factory, RoleNames.Admin);
        var target = await TestAccounts.CreateAsync(_factory, RoleNames.Admin);
        var token = await TestAccounts.LoginAsync(_factory, actor);

        // Seul « target » reste admin actif ; « actor » garde un jeton valide alors que son compte est désactivé.
        await DeactivateOtherAdminsAsync(actor.Id, target.Id);
        await TestAccounts.SetActiveAsync(_factory, actor, false);

        var client = TestAccounts.CreateClient(_factory, token);
        var response = await client.PatchAsJsonAsync(
            $"/api/users/{target.Id}/status",
            new { isActive = false });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var stillActive = await FindUserAsync(target.Email!);
        Assert.True(stillActive!.IsActive);

        await TestAccounts.SetActiveAsync(_factory, actor, true);
    }

    [Fact]
    public async Task La_liste_et_le_detail_sont_reserves_aux_admins()
    {
        var cashier = await TestAccounts.CreateAsync(_factory, RoleNames.Caissier);
        var cashierToken = await TestAccounts.LoginAsync(_factory, cashier);
        var cashierClient = TestAccounts.CreateClient(_factory, cashierToken);
        var anonymous = _factory.CreateClient();

        Assert.Equal(HttpStatusCode.Forbidden, (await cashierClient.GetAsync("/api/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync("/api/users")).StatusCode);

        var adminToken = await AdminTokenAsync();
        var adminClient = TestAccounts.CreateClient(_factory, adminToken);
        var created = await CreateAccountAsync(adminClient, RoleNames.Caissier);

        var list = await adminClient.GetAsync("/api/users");
        Assert.Equal(HttpStatusCode.OK, list.StatusCode);
        var accounts = await list.Content.ReadFromJsonAsync<List<AccountDto>>();
        Assert.Contains(accounts!, account => account.Id == created.Id && account.Roles.Contains(RoleNames.Caissier));

        var detail = await adminClient.GetAsync($"/api/users/{created.Id}");
        Assert.Equal(HttpStatusCode.OK, detail.StatusCode);
        Assert.Equal(
            HttpStatusCode.NotFound,
            (await adminClient.GetAsync($"/api/users/{Guid.NewGuid()}")).StatusCode);
    }

    private async Task<string> AdminTokenAsync()
    {
        var admin = await TestAccounts.CreateAsync(_factory, RoleNames.Admin);
        return await TestAccounts.LoginAsync(_factory, admin);
    }

    private static async Task<AccountDto> CreateAccountAsync(HttpClient adminClient, string role)
    {
        var email = NewEmail(role.ToLowerInvariant());
        var response = await adminClient.PostAsJsonAsync("/api/users", new
        {
            email,
            fullName = $"Compte {role}",
            password = NewPassword,
            role,
        });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<AccountDto>())!;
    }

    private static object ValidCreateRequest()
    {
        var email = NewEmail("nouveau");
        return new
        {
            email,
            fullName = "Nouveau compte",
            password = NewPassword,
            role = RoleNames.Caissier,
        };
    }

    private static string NewEmail(string prefix) => $"{prefix}-{Guid.NewGuid():N}@poserp.test";

    private async Task<AppUser?> FindUserAsync(string email)
    {
        using var scope = _factory.Services.CreateScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
        return await userManager.FindByEmailAsync(email);
    }

    private async Task DeactivateOtherAdminsAsync(Guid actorId, Guid targetId)
    {
        using var scope = _factory.Services.CreateScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
        var admins = await userManager.GetUsersInRoleAsync(RoleNames.Admin);
        foreach (var admin in admins.Where(admin => admin.IsActive && admin.Id != actorId && admin.Id != targetId))
        {
            admin.IsActive = false;
            var result = await userManager.UpdateAsync(admin);
            Assert.True(result.Succeeded, TestAccounts.Describe(result));
        }
    }
}
