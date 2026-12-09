using PosErp.Domain.Common;
using PosErp.Domain.Entities;
using PosErp.Domain.Enums;

namespace PosErp.Tests.Domain;

public class StockMovementTests
{
    private static readonly Guid ProductId = Guid.NewGuid();
    private static readonly Guid SaleId = Guid.NewGuid();

    [Fact]
    public void SaleMovement_StoresANegativeQuantity()
    {
        var movement = new StockMovement(
            StockMovementType.Sale,
            ProductId,
            quantity: -2,
            saleId: SaleId);

        Assert.Equal(-2, movement.Quantity);
        Assert.Equal(SaleId, movement.SaleId);
    }

    [Fact]
    public void SaleMovement_RejectsPositiveQuantity()
    {
        Assert.Throws<DomainException>(() => new StockMovement(
            StockMovementType.Sale, ProductId, quantity: 2, saleId: SaleId));
    }

    [Fact]
    public void SaleMovement_RequiresASale()
    {
        Assert.Throws<DomainException>(() => new StockMovement(
            StockMovementType.Sale, ProductId, quantity: -2));
    }

    [Fact]
    public void CancellationMovement_RequiresASale()
    {
        Assert.Throws<DomainException>(() => new StockMovement(
            StockMovementType.Cancellation, ProductId, quantity: -2));
    }

    [Fact]
    public void RestockMovement_RejectsNegativeQuantity()
    {
        Assert.Throws<DomainException>(() => new StockMovement(
            StockMovementType.Restock, ProductId, quantity: -2));
    }

    [Fact]
    public void Movement_RejectsZeroQuantity()
    {
        Assert.Throws<DomainException>(() => new StockMovement(
            StockMovementType.Restock, ProductId, quantity: 0));
    }

    [Fact]
    public void Movement_RejectsEmptyProduct()
    {
        Assert.Throws<DomainException>(() => new StockMovement(
            StockMovementType.Restock, Guid.Empty, quantity: 1));
    }
}
