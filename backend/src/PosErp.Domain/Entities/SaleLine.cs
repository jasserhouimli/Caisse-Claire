using PosErp.Domain.Common;

namespace PosErp.Domain.Entities;

public class SaleLine
{
    public Guid Id { get; private set; }

    public Guid SaleId { get; private set; }

    public Guid ProductId { get; private set; }

    public int Quantity { get; private set; }

    // Prix figé à la saisie : le catalogue peut changer de prix après coup.
    public decimal UnitPrice { get; private set; }

    // Fraction : 0.20 pour 20 %.
    public decimal TaxRate { get; private set; }

    public decimal LineDiscount { get; private set; }

    public decimal Subtotal => decimal.Round(Quantity * UnitPrice, 2, MidpointRounding.AwayFromZero);

    // TVA arrondie au centime par ligne, les demi-centimes vers le haut.
    public decimal TaxAmount => decimal.Round((Subtotal - LineDiscount) * TaxRate, 2, MidpointRounding.AwayFromZero);

    public decimal Total => Subtotal - LineDiscount + TaxAmount;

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
