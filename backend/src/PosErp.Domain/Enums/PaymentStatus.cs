namespace PosErp.Domain.Enums;

/// <summary>
/// Cycle de vie d'un paiement : en attente, puis accepté ou refusé.
/// </summary>
public enum PaymentStatus
{
    Pending,
    Accepted,
    Refused
}
