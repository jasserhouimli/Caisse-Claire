using PosErp.Domain.Entities;
using PosErp.Infrastructure.Data.Seed;

namespace PosErp.Tests.Infrastructure;

/// <summary>
/// Les données du seed passent par les constructeurs du domaine :
/// si le seed change, ces tests disent ce qui est devenu invalide.
/// </summary>
public sealed class CatalogueSeederTests
{
    [Fact]
    public void Les_categories_du_seed_sont_valides_et_uniques()
    {
        Assert.NotEmpty(CatalogueSeeder.Categories);

        var names = CatalogueSeeder.Categories.Select(c => c.Name).ToList();
        Assert.Equal(names.Count, names.Distinct(StringComparer.Ordinal).Count());

        foreach (var name in names)
        {
            // Le constructeur lève DomainException si le nom est vide.
            var category = new Category(name);
            Assert.Equal(name, category.Name);
        }
    }

    [Fact]
    public void Chaque_produit_du_seed_satisfait_les_invariants_du_domaine()
    {
        Assert.NotEmpty(CatalogueSeeder.Products);

        var categories = CatalogueSeeder.Categories
            .ToDictionary(c => c.Name, c => new Category(c.Name), StringComparer.Ordinal);

        foreach (var seed in CatalogueSeeder.Products)
        {
            // Lève KeyNotFoundException si le produit vise une catégorie inexistante.
            var categoryId = categories[seed.CategoryName].Id;

            // Lève DomainException si prix, TVA ou SKU sont invalides.
            var product = new Product(seed.Sku, seed.Name, seed.Price, seed.TaxRate, categoryId, seed.Barcode);

            // Le constructeur crée le stock à zéro : c'est le seed qui l'alimente.
            product.Stock.Increase(seed.Quantity);
            Assert.Equal(seed.Quantity, product.Stock.Quantity);
        }
    }

    [Fact]
    public void Les_sku_et_les_codes_barres_sont_uniques()
    {
        var skus = CatalogueSeeder.Products.Select(p => p.Sku).ToList();
        Assert.Equal(skus.Count, skus.Distinct(StringComparer.Ordinal).Count());

        // Les codes-barres sont facultatifs : seuls ceux qui existent doivent être uniques.
        var barcodes = CatalogueSeeder.Products
            .Where(p => p.Barcode is not null)
            .Select(p => p.Barcode!)
            .ToList();

        Assert.Equal(barcodes.Count, barcodes.Distinct(StringComparer.Ordinal).Count());
        Assert.NotEmpty(barcodes);
    }

    [Fact]
    public void Les_quantites_initiales_sont_strictement_positives()
    {
        // Stock.Increase refuse une quantité nulle ou négative.
        Assert.All(CatalogueSeeder.Products, seed => Assert.True(seed.Quantity > 0));
    }
}
