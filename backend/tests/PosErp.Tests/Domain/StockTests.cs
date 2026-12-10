using PosErp.Domain.Common;
using PosErp.Domain.Entities;

namespace PosErp.Tests.Domain;

public class StockTests
{
    private static readonly Guid ProductId = Guid.NewGuid();

    [Fact]
    public void Constructor_RejectsNegativeQuantity()
    {
        Assert.Throws<DomainException>(() => new Stock(ProductId, quantity: -1));
    }

    [Fact]
    public void Constructor_RejectsNegativeReorderLevel()
    {
        Assert.Throws<DomainException>(() => new Stock(ProductId, reorderLevel: -1));
    }

    [Fact]
    public void Increase_AddsQuantity()
    {
        var stock = new Stock(ProductId, quantity: 3);

        stock.Increase(4);

        Assert.Equal(7, stock.Quantity);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public void Increase_RejectsNonPositiveQuantity(int quantity)
    {
        var stock = new Stock(ProductId, quantity: 3);

        Assert.Throws<DomainException>(() => stock.Increase(quantity));
        Assert.Equal(3, stock.Quantity);
    }

    [Fact]
    public void Decrease_RemovesQuantity()
    {
        var stock = new Stock(ProductId, quantity: 5);

        stock.Decrease(2);

        Assert.Equal(3, stock.Quantity);
    }

    [Fact]
    public void Decrease_AllowsReachingZero()
    {
        var stock = new Stock(ProductId, quantity: 2);

        stock.Decrease(2);

        Assert.Equal(0, stock.Quantity);
    }

    [Fact]
    public void Decrease_RefusesQuantityAboveAvailableAndKeepsStockUntouched()
    {
        var stock = new Stock(ProductId, quantity: 2);

        Assert.Throws<DomainException>(() => stock.Decrease(3));
        Assert.Equal(2, stock.Quantity);
    }

    [Fact]
    public void Decrease_RejectsNonPositiveQuantity()
    {
        var stock = new Stock(ProductId, quantity: 2);

        Assert.Throws<DomainException>(() => stock.Decrease(0));
    }

    [Fact]
    public void IsBelowReorderLevel_IsTrueAtOrUnderTheThreshold()
    {
        var stock = new Stock(ProductId, quantity: 5, reorderLevel: 5);

        Assert.True(stock.IsBelowReorderLevel);
    }

    [Fact]
    public void IsBelowReorderLevel_IsFalseAboveTheThreshold()
    {
        var stock = new Stock(ProductId, quantity: 6, reorderLevel: 5);

        Assert.False(stock.IsBelowReorderLevel);
    }
}
