namespace PosErp.Domain.Enums;

/// <summary>
/// Origine d'un mouvement de stock.
/// </summary>
public enum StockMovementType
{
    /// <summary>Sortie de stock provoquée par une vente.</summary>
    Sale,

    /// <summary>Réapprovisionnement ou retour fournisseur.</summary>
    Restock,

    /// <summary>Réintégration de stock après annulation d'une vente.</summary>
    Cancellation,

    /// <summary>Correction manuelle d'inventaire.</summary>
    Adjustment
}
