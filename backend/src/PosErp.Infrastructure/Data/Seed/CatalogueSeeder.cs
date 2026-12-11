using Microsoft.EntityFrameworkCore;
using PosErp.Domain.Entities;

namespace PosErp.Infrastructure.Data.Seed;

/// <summary>
/// Données de démonstration du catalogue : catégories, produits et stock initial.
/// Le seed est idempotent : on peut le relancer sans doublon ni écrasement.
/// Les utilisateurs et les rôles arrivent avec ASP.NET Identity (#2).
/// </summary>
public static class CatalogueSeeder
{
    public static readonly CategorySeed[] Categories =
    [
        new("Boissons"),
        new("Snacks"),
        new("Épicerie"),
        new("Frais"),
        new("Hygiène"),
    ];

    public static readonly ProductSeed[] Products =
    [
        new("BOI-COCA-33", "Coca-Cola 33 cl", 1.20m, 0.20m, "Boissons", "5449000000996", 48),
        new("BOI-EAU-15", "Eau minérale 1,5 L", 0.90m, 0.20m, "Boissons", "8000500310427", 36),
        new("BOI-JUS-1L", "Jus d'orange 1 L", 2.10m, 0.20m, "Boissons", null, 24),
        new("SNK-CHI-150", "Chips nature 150 g", 1.80m, 0.20m, "Snacks", "3168930010505", 30),
        new("SNK-BAR-CHOC", "Barre chocolat 45 g", 0.95m, 0.20m, "Snacks", null, 60),
        new("EPI-PAT-500", "Pâtes penne 500 g", 1.10m, 0.055m, "Épicerie", "8000500099447", 40),
        new("EPI-RIZ-1K", "Riz basmati 1 kg", 2.40m, 0.055m, "Épicerie", null, 25),
        new("EPI-CAF-250", "Café moulu 250 g", 3.50m, 0.055m, "Épicerie", "3017620422003", 20),
        new("FRA-LAI-1L", "Lait demi-écrémé 1 L", 1.05m, 0.055m, "Frais", "3168930010116", 30),
        new("FRA-YAO-X4", "Yaourts nature x4", 1.60m, 0.055m, "Frais", null, 22),
        new("HYG-SAV-500", "Savon liquide 500 ml", 2.20m, 0.20m, "Hygiène", null, 18),
        new("HYG-PAP-X6", "Papier toilette x6", 3.90m, 0.20m, "Hygiène", "3168930010888", 15),
    ];

    /// <summary>Insère ce qui manque, puis enregistre une seule fois.</summary>
    public static async Task SeedAsync(PosErpDbContext context, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(context);

        var categoriesByName = (await context.Categories.ToListAsync(cancellationToken))
            .ToDictionary(c => c.Name, StringComparer.Ordinal);

        foreach (var seed in Categories)
        {
            if (categoriesByName.ContainsKey(seed.Name))
            {
                continue;
            }

            var category = new Category(seed.Name);
            context.Categories.Add(category);
            categoriesByName[seed.Name] = category;
        }

        var existingSkus = (await context.Products.Select(p => p.Sku).ToListAsync(cancellationToken))
            .ToHashSet(StringComparer.Ordinal);

        foreach (var seed in Products)
        {
            if (existingSkus.Contains(seed.Sku))
            {
                continue;
            }

            var product = new Product(
                seed.Sku,
                seed.Name,
                seed.Price,
                seed.TaxRate,
                categoriesByName[seed.CategoryName].Id,
                seed.Barcode);

            // Le stock est créé par le domaine avec le produit : on le renseigne ensuite.
            product.Stock.Increase(seed.Quantity);
            context.Products.Add(product);
        }

        await context.SaveChangesAsync(cancellationToken);
    }

    public sealed record CategorySeed(string Name);

    public sealed record ProductSeed(
        string Sku,
        string Name,
        decimal Price,
        decimal TaxRate,
        string CategoryName,
        string? Barcode,
        int Quantity);
}
