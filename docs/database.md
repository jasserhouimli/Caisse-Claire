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
