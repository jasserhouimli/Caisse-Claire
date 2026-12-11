using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;
using PosErp.Domain.Entities;
using PosErp.Infrastructure.Data;

namespace PosErp.Tests.Infrastructure;

/// <summary>
/// Vérifie le mappage EF Core sans base de données : le modèle se construit
/// et reflète le schéma décrit dans docs/database.md.
/// </summary>
public sealed class PosErpDbContextModelTests
{
    [Fact]
    public void Le_modele_se_construit_sans_erreur()
    {
        using var context = CreateContext();

        Assert.NotNull(context.Model);
    }

    [Fact]
    public void Les_entites_sont_mappees_vers_les_tables_attendues()
    {
        using var context = CreateContext();

        var expectedTables = new Dictionary<Type, string>
        {
            [typeof(Category)] = "categories",
            [typeof(Product)] = "products",
            [typeof(Stock)] = "stocks",
            [typeof(StockMovement)] = "stock_movements",
            [typeof(Sale)] = "sales",
            [typeof(SaleLine)] = "sale_lines",
            [typeof(Payment)] = "payments",
        };

        foreach (var (entityType, tableName) in expectedTables)
        {
            var entity = context.Model.FindEntityType(entityType);

            Assert.NotNull(entity);
            Assert.Equal(tableName, entity.GetTableName());
        }
    }

    [Fact]
    public void Les_lignes_sont_attachees_a_leur_vente()
    {
        using var context = CreateContext();

        var sale = context.Model.FindEntityType(typeof(Sale));
        Assert.NotNull(sale);

        var lines = sale.FindNavigation(nameof(Sale.Lines));
        Assert.NotNull(lines);
        Assert.True(lines.IsCollection);

        var foreignKey = lines.ForeignKey;
        Assert.Equal("sale_id", foreignKey.Properties.Single().GetColumnName());
        Assert.Equal(DeleteBehavior.Cascade, foreignKey.DeleteBehavior);
    }

    [Fact]
    public void Le_stock_a_une_contrainte_de_non_negativite()
    {
        using var context = CreateContext();

        // Les contraintes CHECK ne vivent que dans le modèle de conception.
        var stock = context.GetService<IDesignTimeModel>().Model.FindEntityType(typeof(Stock));
        Assert.NotNull(stock);

        Assert.Contains(
            stock.GetCheckConstraints(),
            constraint => constraint.Name == "ck_stocks_quantity_non_negative");
    }

    [Fact]
    public void Les_identifiants_metier_sont_uniques()
    {
        using var context = CreateContext();

        var product = context.Model.FindEntityType(typeof(Product));
        Assert.NotNull(product);

        Assert.Contains(product.GetIndexes(), index => index.Properties.Any(p => p.Name == nameof(Product.Sku)) && index.IsUnique);
        Assert.Contains(product.GetIndexes(), index => index.Properties.Any(p => p.Name == nameof(Product.Barcode)) && index.IsUnique);
    }

    private static PosErpDbContext CreateContext()
    {
        // Le modèle se construit sans ouvrir de connexion : aucune base n'est nécessaire.
        var options = new DbContextOptionsBuilder<PosErpDbContext>()
            .UseNpgsql("Host=localhost;Port=5432;Database=poserp_test")
            .Options;

        return new PosErpDbContext(options);
    }
}
