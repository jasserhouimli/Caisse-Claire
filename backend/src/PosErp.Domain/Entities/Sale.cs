using PosErp.Domain.Common;
using PosErp.Domain.Enums;

namespace PosErp.Domain.Entities;

/// <summary>
/// Vente en cours de saisie puis payée. Une vente payée ne se modifie plus.
/// </summary>
public class Sale
{
    private readonly List<SaleLine> _lines = [];

    public Guid Id { get; private set; }

    public Guid CashierId { get; private set; }

    public SaleStatus Status { get; private set; }

    // Les totaux sont calculés par le domaine (#10), pas par les couches appelantes.
    public decimal Subtotal { get; private set; }

    public decimal TaxTotal { get; private set; }

    public decimal DiscountTotal { get; private set; }

    public decimal Total { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset? PaidAt { get; private set; }

    public IReadOnlyList<SaleLine> Lines => _lines.AsReadOnly();

    public bool IsDraft => Status == SaleStatus.Draft;

    private Sale()
    {
        // Constructeur requis par EF Core.
    }

    public Sale(Guid cashierId, DateTimeOffset? createdAt = null)
    {
        if (cashierId == Guid.Empty)
        {
            throw new DomainException("Une vente doit être rattachée à un caissier.");
        }

        Id = Guid.NewGuid();
        CashierId = cashierId;
        Status = SaleStatus.Draft;
        CreatedAt = createdAt ?? DateTimeOffset.UtcNow;
    }

    /// <summary>Ajoute une ligne au panier. Refusé dès que la vente n'est plus un brouillon.</summary>
    public SaleLine AddLine(
        Guid productId,
        int quantity,
        decimal unitPrice,
        decimal taxRate,
        decimal lineDiscount = 0m)
    {
        EnsureDraft();

        var line = new SaleLine(Id, productId, quantity, unitPrice, taxRate, lineDiscount);
        _lines.Add(line);

        return line;
    }

    /// <summary>Retire une ligne du panier. Refusé dès que la vente n'est plus un brouillon.</summary>
    public void RemoveLine(Guid lineId)
    {
        EnsureDraft();

        var line = _lines.FirstOrDefault(l => l.Id == lineId)
            ?? throw new DomainException("Ligne de vente introuvable dans ce panier.");

        _lines.Remove(line);
    }

    /// <summary>Passe la vente en payée. Une vente vide ne peut pas être payée.</summary>
    public void MarkPaid(DateTimeOffset? paidAt = null)
    {
        EnsureDraft();

        if (_lines.Count == 0)
        {
            throw new DomainException("Impossible de payer une vente sans ligne.");
        }

        Status = SaleStatus.Paid;
        PaidAt = paidAt ?? DateTimeOffset.UtcNow;
    }

    /// <summary>
    /// Annule une vente non payée. Une vente payée reste immuable : l'annulation se fera
    /// par une écriture compensatoire (#14), pas par modification de la vente.
    /// </summary>
    public void Cancel()
    {
        if (Status == SaleStatus.Paid)
        {
            throw new DomainException(
                "Une vente payée ne peut pas être annulée : une écriture compensatoire est nécessaire.");
        }

        if (Status == SaleStatus.Cancelled)
        {
            throw new DomainException("Cette vente est déjà annulée.");
        }

        Status = SaleStatus.Cancelled;
    }

    private void EnsureDraft()
    {
        if (Status != SaleStatus.Draft)
        {
            throw new DomainException($"Une vente en statut {Status} ne peut plus être modifiée.");
        }
    }
}
