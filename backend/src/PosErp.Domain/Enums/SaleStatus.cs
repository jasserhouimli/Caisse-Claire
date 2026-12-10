namespace PosErp.Domain.Enums;

/// <summary>
/// Statut d'une vente : en cours de saisie, payée, puis éventuellement annulée.
/// </summary>
public enum SaleStatus
{
    Draft,
    Paid,
    Cancelled
}
