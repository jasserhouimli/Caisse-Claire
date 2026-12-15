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

## Migration initiale (#1)

La première migration (`InitialCreate`, dans `PosErp.Infrastructure/Data/Migrations`) crée
les tables suivantes. Les noms sont en snake_case, une table par entité du domaine :

| Table | Remarques |
|---|---|
| `categories` | `name` unique |
| `products` | `sku` unique, `barcode` unique partiel (`NULL` accepté), FK `category_id` en `RESTRICT` |
| `stocks` | clé primaire `product_id` (= FK produit, `CASCADE`), contrainte `ck_stocks_quantity_non_negative` |
| `sales` | FK `cashier_id` sans contrainte : les utilisateurs viennent d'ASP.NET Identity (#2) |
| `sale_lines` | FK `sale_id` en `CASCADE`, FK `product_id` en `RESTRICT` |
| `payments` | FK `sale_id` en `CASCADE` |
| `stock_movements` | FK `product_id` et `sale_id` en `RESTRICT` : l'historique reste intact |

Choix pris pour cette migration :

- **Identifiants** : `uuid`, générés par le domaine (`Guid.NewGuid()`), `ValueGeneratedNever` côté EF.
- **Enums** : stockés en `character varying(30)` avec le nom de la valeur (`Draft`, `Cash`…),
  lisible en SQL et conforme au schéma ci-dessus.
- **Montants** : `numeric(18,2)`. `TaxRate` est une fraction : `numeric(9,6)` pour garder
  des taux fins (0.0555 = 5,55 %).
- **Horodatages** : `timestamp with time zone` (`DateTimeOffset` UTC).
- **Index** : uniques sur `sku`, `barcode`, `categories.name` ; `sales(created_at)`,
  `sales(status)`, `stock_movements(product_id, created_at)` et les index de clés étrangères.
- **Suppressions** : `RESTRICT` dès que l'historique compte (vente, produit, catégorie),
  `CASCADE` pour les objets dépendants d'un seul parent (stock du produit, lignes et paiements
  de la vente).

Le schéma est vérifié par les tests du modèle (`PosErp.Tests/Infrastructure`), qui construisent
le modèle EF sans base de données.

## Précisions apportées par le domaine (#5)

- **Utilisateur** : il reste géré par ASP.NET Identity (#2). Le domaine ne manipule que des identifiants (`Sale.CashierId`, `StockMovement.UserId`), sans entité `User` ni navigation.
- **Horodatages** : `DateTimeOffset` en UTC (`CreatedAt`, `PaidAt`, `PrintedAt`).
- **TVA** : `TaxRate` (produit et ligne de vente) est une **fraction** entre 0 et 1, donc `0.20` pour 20 %. La question HT / TTC reste ouverte et se tranche dans #10.
- **Mouvement de stock** : `Quantity` est le delta appliqué au stock. Négatif pour `Sale` et `Cancellation`, positif pour `Restock`, non nul dans tous les cas. Un mouvement `Sale` ou `Cancellation` doit référencer une vente.
- **Enums** : `SaleStatus` (`Draft`, `Paid`, `Cancelled`), `PaymentMethod` (`Cash`, `Card`), `PaymentStatus` (`Pending`, `Accepted`, `Refused`), `StockMovementType` (`Sale`, `Restock`, `Cancellation`, `Adjustment`).
- **Erreurs métier** : une règle violée lève une `DomainException` dans `PosErp.Domain`. L'API la traduira en 400 dans ses endpoints (#12, #14).
- **Totaux** : les colonnes `Subtotal`, `TaxTotal`, `DiscountTotal` et `Total` existent sur `Sale` mais restent à 0 tant que le calcul n'est pas fait (#10).

## Identity (#2)

ASP.NET Identity est branché sur `PosErpDbContext` (`IdentityDbContext<AppUser, AppRole, Guid>`).
Le bloc `USER` du diagramme correspond à la table `users` : le mot de passe y est haché par Identity.

| Table | Remarques |
|---|---|
| `users` | `id` en `uuid`, index unique `UserNameIndex` sur `normalized_user_name` et index `EmailIndex` sur `normalized_email` |
| `roles` | `RoleNameIndex` unique sur `normalized_name` |
| `user_roles` | clé primaire composite (`user_id`, `role_id`), `CASCADE` des deux côtés |
| `user_claims`, `role_claims`, `user_logins`, `user_tokens` | tables d'Identity, encore inutilisées |

- **Rôles** : `Admin` et `Caissier` (`PosErp.Domain/Identity/RoleNames`). Aucun compte n'est seedé : les utilisateurs et leurs rôles viendront d'une issue dédiée.
- **Jeton** : `POST /api/auth/login` vérifie le mot de passe (`UserManager.CheckPasswordAsync`) et renvoie un JWT HS256 signé avec `Jwt__Key` (60 minutes par défaut, émetteur et audience dans `appsettings.json`). Les rôles partent en claims `ClaimTypes.Role`.
- **Clés** : contrairement aux entités du domaine, l'`id` d'un utilisateur ou d'un rôle est généré par EF à l'insertion.
