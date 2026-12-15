using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using PosErp.Infrastructure.Data;
using PosErp.Infrastructure.Data.Identity;
using PosErp.Infrastructure.Data.Seed;

// .env local (clé JWT) : chargé avant la configuration, s'il existe à la racine du dépôt.
LoadLocalEnv();

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();

var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException(
        "Chaîne de connexion 'Default' introuvable : appsettings.Development.json ou variable ConnectionStrings__Default.");

builder.Services.AddDbContext<PosErpDbContext>(options => options.UseNpgsql(connectionString));

var jwtSection = builder.Configuration.GetSection("Jwt");
var jwtKey = jwtSection["Key"];
if (string.IsNullOrWhiteSpace(jwtKey) || Encoding.UTF8.GetByteCount(jwtKey) < 32)
{
    throw new InvalidOperationException(
        "Clé de signature JWT absente ou trop courte (32 octets minimum) : copie .env.example en .env puis remplis Jwt__Key (voir README).");
}

builder.Services.AddIdentityCore<AppUser>(options => options.User.RequireUniqueEmail = true)
    .AddRoles<AppRole>()
    .AddEntityFrameworkStores<PosErpDbContext>();

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtSection["Issuer"],
            ValidateAudience = true,
            ValidAudience = jwtSection["Audience"],
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateLifetime = true,
        };
    });

builder.Services.AddAuthorization();

var app = builder.Build();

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

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();

static void LoadLocalEnv()
{
    var directory = new DirectoryInfo(Directory.GetCurrentDirectory());
    while (directory is not null)
    {
        var path = Path.Combine(directory.FullName, ".env");
        if (File.Exists(path))
        {
            DotNetEnv.Env.Load(path);
            return;
        }

        directory = directory.Parent;
    }
}

public partial class Program
{
}
