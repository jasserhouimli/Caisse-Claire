using PosErp.Domain.Common;

namespace PosErp.Domain.Entities;

/// <summary>
/// Ligne d'une vente : un produit, une quantité, un prix unitaire figé au moment de la saisie.
/// </summary>
public class SaleLine
{
    public Guid Id { get; private set; }

    public Guid SaleId { get; private set; }

    public Guid ProductId { get; private set; }

    public int Quantity { get; private set; }

    public decimal UnitPrice { get; private set; }

    /// <summary>Taux de TVA en fraction : 0.20 pour 20 %.</summary>
    public decimal TaxRate { get; private set; }

    public decimal LineDiscount { get; private set; }

    private SaleLine()
    {
        // Constructeur requis par EF Core.
    }

    internal SaleLine(
        Guid saleId,
        Guid productId,
        int quantity,
        decimal unitPrice,
        decimal taxRate,
        decimal lineDiscount)
    {
        if (saleId == Guid.Empty)
        {
            throw new DomainException("Une ligne de vente doit être rattachée à une vente.");
        }

        if (productId == Guid.Empty)
        {
            throw new DomainException("Une ligne de vente doit référencer un produit.");
        }

        if (quantity <= 0)
        {
            throw new DomainException("La quantité d'une ligne doit être strictement positive.");
        }

        if (unitPrice < 0)
        {
            throw new DomainException("Le prix unitaire d'une ligne ne peut pas être négatif.");
        }

        if (taxRate is < 0 or > 1)
        {
            throw new DomainException("Le taux de TVA d'une ligne doit être compris entre 0 et 1 (0.20 = 20 %).");
        }

        if (lineDiscount < 0)
        {
            throw new DomainException("La remise d'une ligne ne peut pas être négative.");
        }

        if (lineDiscount > quantity * unitPrice)
        {
            throw new DomainException("La remise d'une ligne ne peut pas dépasser le montant de la ligne.");
        }

        Id = Guid.NewGuid();
        SaleId = saleId;
        ProductId = productId;
        Quantity = quantity;
        UnitPrice = unitPrice;
        TaxRate = taxRate;
        LineDiscount = lineDiscount;
    }
}
