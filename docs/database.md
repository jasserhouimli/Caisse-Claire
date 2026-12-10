# Modèle de données

Brouillon du schéma, à faire évoluer avec les migrations EF Core. Les noms peuvent encore bouger.

```mermaid
erDiagram
    USER ||--o{ SALE : encaisse
    USER ||--o{ STOCK_MOVEMENT : effectue
    CATEGORY ||--o{ PRODUCT : contient
    PRODUCT ||--|| STOCK : possede
    PRODUCT ||--o{ STOCK_MOVEMENT : concerne
    SALE ||--|{ SALE_LINE : contient
    PRODUCT ||--o{ SALE_LINE : vendu_dans
    SALE ||--o{ PAYMENT : reglee_par
    SALE ||--o| RECEIPT : genere

    USER {
        guid Id PK
        string FullName
        string Email
        string PasswordHash
        string Role
        bool IsActive
    }

    CATEGORY {
        guid Id PK
        string Name
    }

    PRODUCT {
        guid Id PK
        string Sku
        string Barcode
        string Name
        decimal Price
        decimal TaxRate
        guid CategoryId FK
        bool IsActive
    }

    STOCK {
        guid ProductId PK
        int Quantity
        int ReorderLevel
    }

    STOCK_MOVEMENT {
        guid Id PK
        guid ProductId FK
        guid UserId FK
        guid SaleId FK
        string Type
        int Quantity
        string Reason
        datetime CreatedAt
    }

    SALE {
        guid Id PK
        guid CashierId FK
        string Status
        decimal Subtotal
        decimal TaxTotal
        decimal DiscountTotal
        decimal Total
        datetime CreatedAt
        datetime PaidAt
    }

    SALE_LINE {
        guid Id PK
        guid SaleId FK
        guid ProductId FK
        int Quantity
        decimal UnitPrice
        decimal TaxRate
        decimal LineDiscount
    }

    PAYMENT {
        guid Id PK
        guid SaleId FK
        string Method
        decimal Amount
        string Status
        string Reference
        datetime CreatedAt
    }

    RECEIPT {
        guid Id PK
        guid SaleId FK
        string Number
        datetime PrintedAt
    }
```

## Quelques règles

- Les montants sont en `decimal(18,2)`, jamais en `double`.
- `Stock.Quantity` ne passe jamais en négatif : contrainte SQL + règle métier.
- Une vente payée ne se modifie pas. Une annulation crée une écriture compensatoire au lieu de supprimer la vente.
- `Receipt.Number` est unique et séquentiel.
- Question encore ouverte : on stocke les prix HT ou TTC ? À trancher avant la première migration.

## Précisions apportées par le domaine (#5)

- **Utilisateur** : il reste géré par ASP.NET Identity (#2). Le domaine ne manipule que des identifiants (`Sale.CashierId`, `StockMovement.UserId`), sans entité `User` ni navigation.
- **Horodatages** : `DateTimeOffset` en UTC (`CreatedAt`, `PaidAt`, `PrintedAt`).
- **TVA** : `TaxRate` (produit et ligne de vente) est une **fraction** entre 0 et 1, donc `0.20` pour 20 %. La question HT / TTC reste ouverte et se tranche dans #10.
- **Mouvement de stock** : `Quantity` est le delta appliqué au stock. Négatif pour `Sale` et `Cancellation`, positif pour `Restock`, non nul dans tous les cas. Un mouvement `Sale` ou `Cancellation` doit référencer une vente.
- **Enums** : `SaleStatus` (`Draft`, `Paid`, `Cancelled`), `PaymentMethod` (`Cash`, `Card`), `PaymentStatus` (`Pending`, `Accepted`, `Refused`), `StockMovementType` (`Sale`, `Restock`, `Cancellation`, `Adjustment`).
- **Erreurs métier** : une règle violée lève une `DomainException` dans `PosErp.Domain`. L'API la traduira en 400 dans ses endpoints (#12, #14).
- **Totaux** : les colonnes `Subtotal`, `TaxTotal`, `DiscountTotal` et `Total` existent sur `Sale` mais restent à 0 tant que le calcul n'est pas fait (#10).
