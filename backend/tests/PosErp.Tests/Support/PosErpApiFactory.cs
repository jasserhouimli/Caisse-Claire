using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using PosErp.Infrastructure.Data;

namespace PosErp.Tests.Support;

public sealed class PosErpApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    // Clé de test dédiée : elle ne doit jamais servir ailleurs qu'ici.
    public const string JwtKey = "poserp-tests-signing-key-0123456789abcdef";

    static PosErpApiFactory()
    {
        // Program lit sa configuration avant que WebApplicationFactory ne puisse la surcharger :
        // les variables d'environnement sont le seul point d'injection garanti.
        Environment.SetEnvironmentVariable("ConnectionStrings__Default", TestDatabase.ConnectionString);
        Environment.SetEnvironmentVariable("Jwt__Key", JwtKey);
    }

    public async Task InitializeAsync()
    {
        await TestDatabase.EnsureDatabaseAsync();

        await using var db = new PosErpDbContext(new DbContextOptionsBuilder<PosErpDbContext>()
            .UseNpgsql(TestDatabase.ConnectionString)
            .Options);
        await db.Database.MigrateAsync();
    }

    Task IAsyncLifetime.DisposeAsync()
    {
        Dispose();
        return Task.CompletedTask;
    }
}
