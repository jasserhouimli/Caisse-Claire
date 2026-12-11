using Microsoft.EntityFrameworkCore;
using PosErp.Infrastructure.Data;
using PosErp.Infrastructure.Data.Seed;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException(
        "Chaîne de connexion 'Default' introuvable : appsettings.Development.json ou variable ConnectionStrings__Default.");

builder.Services.AddDbContext<PosErpDbContext>(options => options.UseNpgsql(connectionString));

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    // Catalogue de démonstration : catégories, produits et stock initial (#1).
    // La migration doit avoir été appliquée avant (voir README).
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<PosErpDbContext>();
    await CatalogueSeeder.SeedAsync(db);
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();
