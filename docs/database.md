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
- Les prix sont stockés **HT** : la TVA est calculée par ligne puis ajoutée au total (voir #10 ci-dessous).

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
- **TVA** : `TaxRate` (produit et ligne de vente) est une **fraction** entre 0 et 1, donc `0.20` pour 20 %. Les prix sont stockés HT et la TVA s'ajoute au calcul des totaux (#10).
- **Mouvement de stock** : `Quantity` est le delta appliqué au stock. Négatif pour `Sale` et `Cancellation`, positif pour `Restock`, non nul dans tous les cas. Un mouvement `Sale` ou `Cancellation` doit référencer une vente.
- **Enums** : `SaleStatus` (`Draft`, `Paid`, `Cancelled`), `PaymentMethod` (`Cash`, `Card`), `PaymentStatus` (`Pending`, `Accepted`, `Refused`), `StockMovementType` (`Sale`, `Restock`, `Cancellation`, `Adjustment`).
- **Erreurs métier** : une règle violée lève une `DomainException` dans `PosErp.Domain`. L'API la traduira en 400 dans ses endpoints (#12, #14).
- **Totaux** : les colonnes `Subtotal`, `TaxTotal`, `DiscountTotal` et `Total` sont calculées par le domaine à chaque ajout ou suppression de ligne (#10).

## Calcul des totaux (#10)

Décision : les prix sont stockés **HT** (`Product.Price`, `SaleLine.UnitPrice`, `SaleLine.LineDiscount`).
La TVA s'ajoute au moment du calcul.

Pour chaque ligne :

- sous-total HT = quantité × prix unitaire, arrondi au centime ;
- base taxable = sous-total HT − remise de ligne ;
- TVA de ligne = base taxable × `TaxRate`, arrondie au centime avec `MidpointRounding.AwayFromZero`
  (un demi-centime est arrondi vers le haut : `0.005` → `0.01`) ;
- total de ligne TTC = base taxable + TVA de ligne.

Pour la vente :

- `Subtotal` = somme des sous-totaux HT des lignes ;
- `DiscountTotal` = somme des remises de ligne ;
- `TaxTotal` = somme des TVA arrondies par ligne, jamais une TVA calculée sur le total ;
- `Total` = `Subtotal` − `DiscountTotal` + `TaxTotal`.

Une vente vide a tous ses totaux à 0. Les remises sont saisies par ligne ; il n'y a pas de remise globale
distincte, `DiscountTotal` en est le cumul. Les totaux sont recalculés par le domaine à chaque ajout ou
suppression de ligne.

## Identity (#2)

ASP.NET Identity est branché sur `PosErpDbContext` (`IdentityDbContext<AppUser, AppRole, Guid>`).
Le bloc `USER` du diagramme correspond à la table `users` : le mot de passe y est haché par Identity.

| Table | Remarques |
|---|---|
| `users` | `id` en `uuid`, `full_name` (200 car. max), `is_active` (vrai par défaut), index unique `UserNameIndex` sur `normalized_user_name` et index `EmailIndex` sur `normalized_email` |
| `roles` | `RoleNameIndex` unique sur `normalized_name` |
| `user_roles` | clé primaire composite (`user_id`, `role_id`), `CASCADE` des deux côtés |
| `user_claims`, `role_claims`, `user_logins`, `user_tokens` | tables d'Identity, encore inutilisées |

- **Rôles** : `Admin` et `Caissier` (`PosErp.Domain/Identity/RoleNames`). Aucun compte ni rôle n'est créé au démarrage : pas de seed ni de compte de démo.
- **Comptes** : gérés par un administrateur via `/api/users` (`POST`, `GET`, `GET /{id}`, `PATCH /{id}/status`). Le rôle est créé à la volée s'il manque et vaut `Caissier` par défaut à la création (`Admin` doit être demandé explicitement). Un compte n'est jamais supprimé, car les ventes référencent le caissier : il est désactivé (`is_active = false`) et le login le refuse. Un admin ne peut ni désactiver son propre compte ni le dernier admin actif.
- **Premier admin** : aucun seed ; en l'absence d'admin, le rôle `Admin` est attribué manuellement en base à un compte existant (procédure SQL dans le README), puis l'utilisateur se reconnecte pour obtenir un jeton portant le rôle.
- **Jeton** : `POST /api/auth/login` vérifie le mot de passe (`UserManager.CheckPasswordAsync`) et renvoie un JWT HS256 signé avec `Jwt__Key` (60 minutes par défaut, émetteur et audience dans `appsettings.json`). Les rôles partent en claims `ClaimTypes.Role`.
- **Clés** : contrairement aux entités du domaine, l'`id` d'un utilisateur ou d'un rôle est généré par EF à l'insertion.
