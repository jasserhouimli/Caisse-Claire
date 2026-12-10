using PosErp.Domain.Common;
using PosErp.Domain.Entities;

namespace PosErp.Tests.Domain;

public class SaleLineTests
{
    private static readonly Guid SaleId = Guid.NewGuid();
    private static readonly Guid ProductId = Guid.NewGuid();

    [Theory]
    [InlineData(0)]
    [InlineData(-2)]
    public void Constructor_RejectsNonPositiveQuantity(int quantity)
    {
        var sale = new Sale(Guid.NewGuid());

        Assert.Throws<DomainException>(() =>
            sale.AddLine(ProductId, quantity: quantity, unitPrice: 10m, taxRate: 0.20m));
    }

    [Fact]
    public void Constructor_RejectsNegativeUnitPrice()
    {
        var sale = new Sale(Guid.NewGuid());

        Assert.Throws<DomainException>(() =>
            sale.AddLine(ProductId, quantity: 1, unitPrice: -1m, taxRate: 0.20m));
    }

    [Theory]
    [InlineData(-0.01)]
    [InlineData(1.01)]
    [InlineData(20)]
    public void Constructor_RejectsTaxRateOutsideUnitRange(decimal taxRate)
    {
        var sale = new Sale(Guid.NewGuid());

        Assert.Throws<DomainException>(() =>
            sale.AddLine(ProductId, quantity: 1, unitPrice: 10m, taxRate: taxRate));
    }

    [Fact]
    public void Constructor_RejectsDiscountAboveLineAmount()
    {
        var sale = new Sale(Guid.NewGuid());

        Assert.Throws<DomainException>(() =>
            sale.AddLine(ProductId, quantity: 2, unitPrice: 5m, taxRate: 0.20m, lineDiscount: 10.01m));
    }

    [Fact]
    public void Constructor_AcceptsDiscountEqualToLineAmount()
    {
        var sale = new Sale(Guid.NewGuid());

        var line = sale.AddLine(ProductId, quantity: 2, unitPrice: 5m, taxRate: 0.20m, lineDiscount: 10m);

        Assert.Equal(10m, line.LineDiscount);
    }

    [Fact]
    public void Constructor_RejectsEmptySaleId()
    {
        Assert.Throws<DomainException>(() =>
            new SaleLine(Guid.Empty, ProductId, quantity: 1, unitPrice: 10m, taxRate: 0.20m, lineDiscount: 0m));
    }
}
