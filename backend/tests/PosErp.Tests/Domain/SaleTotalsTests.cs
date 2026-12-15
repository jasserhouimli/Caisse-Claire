using PosErp.Domain.Entities;

namespace PosErp.Tests.Domain;

public class SaleTotalsTests
{
    private static readonly Guid CashierId = Guid.NewGuid();
    private static readonly Guid ProductA = Guid.NewGuid();
    private static readonly Guid ProductB = Guid.NewGuid();

    [Fact]
    public void EmptySale_HasZeroTotals()
    {
        var sale = new Sale(CashierId);

        Assert.Equal(0m, sale.Subtotal);
        Assert.Equal(0m, sale.DiscountTotal);
        Assert.Equal(0m, sale.TaxTotal);
        Assert.Equal(0m, sale.Total);
    }

    [Fact]
    public void SimpleBasket_ComputesSubtotalTaxAndTotalPerLine()
    {
        var sale = new Sale(CashierId);

        var taxedLine = sale.AddLine(ProductA, quantity: 2, unitPrice: 10m, taxRate: 0.20m);
        var reducedLine = sale.AddLine(ProductB, quantity: 3, unitPrice: 2.50m, taxRate: 0.055m);

        Assert.Equal(20.00m, taxedLine.Subtotal);
        Assert.Equal(4.00m, taxedLine.TaxAmount);
        Assert.Equal(24.00m, taxedLine.Total);
        Assert.Equal(7.50m, reducedLine.Subtotal);
        Assert.Equal(0.41m, reducedLine.TaxAmount);
        Assert.Equal(7.91m, reducedLine.Total);

        Assert.Equal(27.50m, sale.Subtotal);
        Assert.Equal(0m, sale.DiscountTotal);
        Assert.Equal(4.41m, sale.TaxTotal);
        Assert.Equal(31.91m, sale.Total);
    }

    [Fact]
    public void LineDiscounts_ReduceTaxableBaseAndTotals()
    {
        var sale = new Sale(CashierId);

        var discounted = sale.AddLine(ProductA, quantity: 4, unitPrice: 2.50m, taxRate: 0.20m, lineDiscount: 1.50m);
        sale.AddLine(ProductB, quantity: 2, unitPrice: 5m, taxRate: 0.055m);

        Assert.Equal(10.00m, discounted.Subtotal);
        Assert.Equal(1.70m, discounted.TaxAmount);
        Assert.Equal(10.20m, discounted.Total);

        Assert.Equal(20.00m, sale.Subtotal);
        Assert.Equal(1.50m, sale.DiscountTotal);
        Assert.Equal(2.25m, sale.TaxTotal);
        Assert.Equal(20.75m, sale.Total);
    }

    [Fact]
    public void FullLineDiscount_ProducesZeroTaxAndZeroTotalForLine()
    {
        var sale = new Sale(CashierId);

        var line = sale.AddLine(ProductA, quantity: 2, unitPrice: 5m, taxRate: 0.20m, lineDiscount: 10m);

        Assert.Equal(10m, line.Subtotal);
        Assert.Equal(0m, line.TaxAmount);
        Assert.Equal(0m, line.Total);
        Assert.Equal(10m, sale.Subtotal);
        Assert.Equal(10m, sale.DiscountTotal);
        Assert.Equal(0m, sale.TaxTotal);
        Assert.Equal(0m, sale.Total);
    }

    [Fact]
    public void Tax_IsRoundedPerLineWithMidpointAwayFromZero()
    {
        var sale = new Sale(CashierId);

        var midpoint = sale.AddLine(ProductA, quantity: 1, unitPrice: 0.90m, taxRate: 0.05m);
        var halfCent = sale.AddLine(ProductB, quantity: 1, unitPrice: 0.10m, taxRate: 0.05m);

        Assert.Equal(0.05m, midpoint.TaxAmount);
        Assert.Equal(0.01m, halfCent.TaxAmount);
        Assert.Equal(0.06m, sale.TaxTotal);
        Assert.Equal(1.06m, sale.Total);
    }

    [Fact]
    public void Tax_IsSumOfRoundedLineTaxes_NotTaxOnTotal()
    {
        var sale = new Sale(CashierId);

        var first = sale.AddLine(ProductA, quantity: 1, unitPrice: 0.10m, taxRate: 0.055m);
        var second = sale.AddLine(ProductB, quantity: 1, unitPrice: 0.10m, taxRate: 0.055m);

        Assert.Equal(0.01m, first.TaxAmount);
        Assert.Equal(0.01m, second.TaxAmount);
        Assert.Equal(0.20m, sale.Subtotal);
        Assert.Equal(0.02m, sale.TaxTotal);
        Assert.Equal(0.22m, sale.Total);
    }

    [Fact]
    public void Totals_AreRecalculatedWhenLinesAreAddedAndRemoved()
    {
        var sale = new Sale(CashierId);
        var first = sale.AddLine(ProductA, quantity: 1, unitPrice: 10m, taxRate: 0.20m);
        sale.AddLine(ProductB, quantity: 2, unitPrice: 5m, taxRate: 0.10m);

        sale.RemoveLine(first.Id);

        Assert.Equal(10m, sale.Subtotal);
        Assert.Equal(0m, sale.DiscountTotal);
        Assert.Equal(1.00m, sale.TaxTotal);
        Assert.Equal(11.00m, sale.Total);
    }

    [Fact]
    public void RemovingLastLine_ResetsTotalsToZero()
    {
        var sale = new Sale(CashierId);
        var line = sale.AddLine(ProductA, quantity: 2, unitPrice: 10m, taxRate: 0.20m, lineDiscount: 5m);

        sale.RemoveLine(line.Id);

        Assert.Equal(0m, sale.Subtotal);
        Assert.Equal(0m, sale.DiscountTotal);
        Assert.Equal(0m, sale.TaxTotal);
        Assert.Equal(0m, sale.Total);
    }

    [Fact]
    public void MarkPaid_KeepsComputedTotals()
    {
        var sale = new Sale(CashierId);
        sale.AddLine(ProductA, quantity: 2, unitPrice: 10m, taxRate: 0.20m);

        sale.MarkPaid();

        Assert.Equal(20m, sale.Subtotal);
        Assert.Equal(4m, sale.TaxTotal);
        Assert.Equal(24m, sale.Total);
    }
}
