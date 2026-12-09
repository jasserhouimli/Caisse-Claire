using PosErp.Domain.Common;
using PosErp.Domain.Entities;
using PosErp.Domain.Enums;

namespace PosErp.Tests.Domain;

public class SaleTests
{
    private static readonly Guid CashierId = Guid.NewGuid();
    private static readonly Guid ProductId = Guid.NewGuid();

    private static Sale CreateDraft()
    {
        var sale = new Sale(CashierId);
        sale.AddLine(ProductId, quantity: 2, unitPrice: 10m, taxRate: 0.20m);

        return sale;
    }

    [Fact]
    public void Constructor_RejectsEmptyCashier()
    {
        Assert.Throws<DomainException>(() => new Sale(Guid.Empty));
    }

    [Fact]
    public void NewSale_IsDraft()
    {
        var sale = new Sale(CashierId);

        Assert.Equal(SaleStatus.Draft, sale.Status);
        Assert.True(sale.IsDraft);
        Assert.Null(sale.PaidAt);
        Assert.Empty(sale.Lines);
    }

    [Fact]
    public void AddLine_AddsLineToDraft()
    {
        var sale = new Sale(CashierId);

        var line = sale.AddLine(ProductId, quantity: 3, unitPrice: 2.50m, taxRate: 0.20m);

        Assert.Single(sale.Lines);
        Assert.Equal(sale.Id, line.SaleId);
        Assert.Equal(ProductId, line.ProductId);
        Assert.Equal(3, line.Quantity);
    }

    [Fact]
    public void RemoveLine_RemovesLineFromDraft()
    {
        var sale = new Sale(CashierId);
        var line = sale.AddLine(ProductId, quantity: 1, unitPrice: 10m, taxRate: 0.20m);

        sale.RemoveLine(line.Id);

        Assert.Empty(sale.Lines);
    }

    [Fact]
    public void RemoveLine_RejectsUnknownLine()
    {
        var sale = CreateDraft();

        Assert.Throws<DomainException>(() => sale.RemoveLine(Guid.NewGuid()));
        Assert.Single(sale.Lines);
    }

    [Fact]
    public void MarkPaid_RejectsEmptySale()
    {
        var sale = new Sale(CashierId);

        Assert.Throws<DomainException>(() => sale.MarkPaid());
        Assert.True(sale.IsDraft);
    }

    [Fact]
    public void MarkPaid_SetsStatusAndPaidAt()
    {
        var sale = CreateDraft();
        var paidAt = new DateTimeOffset(2026, 1, 15, 10, 30, 0, TimeSpan.Zero);

        sale.MarkPaid(paidAt);

        Assert.Equal(SaleStatus.Paid, sale.Status);
        Assert.Equal(paidAt, sale.PaidAt);
        Assert.False(sale.IsDraft);
    }

    [Fact]
    public void PaidSale_IsImmutable()
    {
        var sale = CreateDraft();
        sale.MarkPaid();

        Assert.Throws<DomainException>(() =>
            sale.AddLine(ProductId, quantity: 1, unitPrice: 10m, taxRate: 0.20m));
        Assert.Throws<DomainException>(() => sale.RemoveLine(sale.Lines[0].Id));
        Assert.Throws<DomainException>(() => sale.MarkPaid());
        Assert.Throws<DomainException>(() => sale.Cancel());
    }

    [Fact]
    public void Cancel_MarksDraftAsCancelled()
    {
        var sale = CreateDraft();

        sale.Cancel();

        Assert.Equal(SaleStatus.Cancelled, sale.Status);
        Assert.Null(sale.PaidAt);
    }

    [Fact]
    public void CancelledSale_CanNoLongerBeModified()
    {
        var sale = CreateDraft();
        sale.Cancel();

        Assert.Throws<DomainException>(() =>
            sale.AddLine(ProductId, quantity: 1, unitPrice: 10m, taxRate: 0.20m));
        Assert.Throws<DomainException>(() => sale.MarkPaid());
        Assert.Throws<DomainException>(() => sale.Cancel());
    }
}
