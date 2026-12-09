using PosErp.Domain.Common;
using PosErp.Domain.Enums;

namespace PosErp.Domain.Entities;

/// <summary>
/// Paiement d'une vente. Le montant suit le cycle en attente -> accepté ou refusé.
/// </summary>
public class Payment
{
    public Guid Id { get; private set; }

    public Guid SaleId { get; private set; }

    public PaymentMethod Method { get; private set; }

    public decimal Amount { get; private set; }

    public PaymentStatus Status { get; private set; }

    /// <summary>Référence externe (numéro de transaction carte, note...).</summary>
    public string? Reference { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }

    public bool IsAccepted => Status == PaymentStatus.Accepted;

    private Payment()
    {
        // Constructeur requis par EF Core.
    }

    public Payment(
        Guid saleId,
        PaymentMethod method,
        decimal amount,
        string? reference = null,
        DateTimeOffset? createdAt = null)
    {
        if (saleId == Guid.Empty)
        {
            throw new DomainException("Un paiement doit être rattaché à une vente.");
        }

        if (amount <= 0)
        {
            throw new DomainException("Le montant d'un paiement doit être strictement positif.");
        }

        if (!Enum.IsDefined(method))
        {
            throw new DomainException("Moyen de paiement inconnu.");
        }

        Id = Guid.NewGuid();
        SaleId = saleId;
        Method = method;
        Amount = amount;
        Status = PaymentStatus.Pending;
        Reference = string.IsNullOrWhiteSpace(reference) ? null : reference.Trim();
        CreatedAt = createdAt ?? DateTimeOffset.UtcNow;
    }

    /// <summary>Accepte le paiement. Seul un paiement en attente peut être accepté.</summary>
    public void Accept(string? reference = null)
    {
        EnsurePending();

        Status = PaymentStatus.Accepted;

        if (!string.IsNullOrWhiteSpace(reference))
        {
            Reference = reference.Trim();
        }
    }

    /// <summary>Refuse le paiement. Seul un paiement en attente peut être refusé.</summary>
    public void Refuse(string? reason = null)
    {
        EnsurePending();

        Status = PaymentStatus.Refused;

        if (!string.IsNullOrWhiteSpace(reason))
        {
            Reference = reason.Trim();
        }
    }

    private void EnsurePending()
    {
        if (Status != PaymentStatus.Pending)
        {
            throw new DomainException($"Un paiement en statut {Status} ne peut plus changer de statut.");
        }
    }
}
