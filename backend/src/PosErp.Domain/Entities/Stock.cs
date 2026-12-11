using PosErp.Domain.Common;

namespace PosErp.Domain.Entities;

public class Stock
{
    public Guid ProductId { get; private set; }

    public int Quantity { get; private set; }

    public int ReorderLevel { get; private set; }

    public bool IsBelowReorderLevel => Quantity <= ReorderLevel;

    private Stock()
    {
        // Constructeur requis par EF Core.
    }

    public Stock(Guid productId, int quantity = 0, int reorderLevel = 0)
    {
        if (productId == Guid.Empty)
        {
            throw new DomainException("Le stock doit être rattaché à un produit.");
        }

        if (quantity < 0)
        {
            throw new DomainException("La quantité en stock ne peut pas être négative.");
        }

        if (reorderLevel < 0)
        {
            throw new DomainException("Le seuil de réapprovisionnement ne peut pas être négatif.");
        }

        ProductId = productId;
        Quantity = quantity;
        ReorderLevel = reorderLevel;
    }

    public void Increase(int quantity)
    {
        if (quantity <= 0)
        {
            throw new DomainException("La quantité à ajouter doit être strictement positive.");
        }

        Quantity += quantity;
    }

    public void Decrease(int quantity)
    {
        if (quantity <= 0)
        {
            throw new DomainException("La quantité à retirer doit être strictement positive.");
        }

        if (quantity > Quantity)
        {
            throw new DomainException($"Stock insuffisant : {Quantity} disponible(s), {quantity} demandé(s).");
        }

        Quantity -= quantity;
    }
}
