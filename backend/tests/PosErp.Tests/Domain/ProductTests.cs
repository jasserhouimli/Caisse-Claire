using PosErp.Domain.Common;
using PosErp.Domain.Entities;

namespace PosErp.Tests.Domain;

public class ProductTests
{
    private static readonly Guid CategoryId = Guid.NewGuid();

    [Fact]
    public void Constructor_CreatesAnEmptyStock()
    {
        var product = new Product("SKU-1", "Café", 3.50m, 0.20m, CategoryId);

        Assert.Equal(product.Id, product.Stock.ProductId);
        Assert.Equal(0, product.Stock.Quantity);
        Assert.True(product.IsActive);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Constructor_RejectsEmptySku(string sku)
    {
        Assert.Throws<DomainException>(() => new Product(sku, "Café", 3.50m, 0.20m, CategoryId));
    }

    [Fact]
    public void Constructor_RejectsEmptyName()
    {
        Assert.Throws<DomainException>(() => new Product("SKU-1", " ", 3.50m, 0.20m, CategoryId));
    }

    [Fact]
    public void Constructor_RejectsNegativePrice()
    {
        Assert.Throws<DomainException>(() => new Product("SKU-1", "Café", -0.01m, 0.20m, CategoryId));
    }

    [Theory]
    [InlineData(-0.01)]
    [InlineData(1.01)]
    public void Constructor_RejectsTaxRateOutsideUnitRange(decimal taxRate)
    {
        Assert.Throws<DomainException>(() => new Product("SKU-1", "Café", 3.50m, taxRate, CategoryId));
    }

    [Fact]
    public void Constructor_RejectsEmptyCategory()
    {
        Assert.Throws<DomainException>(() => new Product("SKU-1", "Café", 3.50m, 0.20m, Guid.Empty));
    }
}
