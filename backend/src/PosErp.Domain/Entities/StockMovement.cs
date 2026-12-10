using PosErp.Domain.Common;
using PosErp.Domain.Enums;

namespace PosErp.Domain.Entities;

/// <summary>
/// Trace d'un mouvement de stock. La quantité est le delta appliqué au stock :
/// négative pour une sortie, positive pour une entrée.
/// </summary>
public class StockMovement
{
    public Guid Id { get; private set; }

    public Guid ProductId { get; private set; }

    public Guid? UserId { get; private set; }

    public Guid? SaleId { get; private set; }

    public StockMovementType Type { get; private set; }

    public int Quantity { get; private set; }

    public string? Reason { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    private StockMovement()
    {
        // Constructeur requis par EF Core.
    }

    public StockMovement(
        StockMovementType type,
        Guid productId,
        int quantity,
        Guid? userId = null,
        Guid? saleId = null,
        string? reason = null,
        DateTimeOffset? createdAt = null)
    {
        if (productId == Guid.Empty)
        {
            throw new DomainException("Un mouvement de stock doit référencer un produit.");
        }

        if (!Enum.IsDefined(type))
        {
            throw new DomainException("Type de mouvement de stock inconnu.");
        }

        if (quantity == 0)
        {
            throw new DomainException("Un mouvement de stock ne peut pas être nul.");
        }

        switch (type)
        {
            case StockMovementType.Sale:
            case StockMovementType.Cancellation:
                if (quantity > 0)
                {
                    throw new DomainException($"Un mouvement de type {type} est une sortie de stock : la quantité doit être négative.");
                }

                if (saleId is null)
                {
                    throw new DomainException($"Un mouvement de type {type} doit référencer une vente.");
                }

                break;

            case StockMovementType.Restock:
                if (quantity < 0)
                {
                    throw new DomainException("Un réapprovisionnement est une entrée de stock : la quantité doit être positive.");
                }

                break;
        }

        Id = Guid.NewGuid();
        Type = type;
        ProductId = productId;
        Quantity = quantity;
        UserId = userId;
        SaleId = saleId;
        Reason = string.IsNullOrWhiteSpace(reason) ? null : reason.Trim();
        CreatedAt = createdAt ?? DateTimeOffset.UtcNow;
    }
}
