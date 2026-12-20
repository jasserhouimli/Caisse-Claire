# Architecture

Le backend est découpé en trois projets, et le frontend est une application React à part. L'idée est simple : le métier vit dans le domaine, l'API s'occupe du HTTP, l'infrastructure parle à PostgreSQL. Comme ça chacun peut avancer sur sa partie sans casser celle des autres.

## Les couches

```
┌──────────────────────────────────────────────┐
│ Frontend React + TypeScript (Vite)            │  localhost:5173
│ Caisse, Produits, Stock, Ventes, Rapports     │
└──────────────────────┬───────────────────────┘
                       │ HTTP / JSON (JWT)
┌──────────────────────▼───────────────────────┐
│ PosErp.Api (ASP.NET Core Web API)             │  localhost:5140
│ Controllers, validation, auth, erreurs        │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│ PosErp.Domain                                │
│ Entités + règles métier (totaux, stock)       │
└──────────────────────▲───────────────────────┘
                       │
┌──────────────────────┴───────────────────────┐
│ PosErp.Infrastructure                        │
│ EF Core, migrations, repositories, JWT        │
└──────────────────────┬───────────────────────┘
                       │
                 PostgreSQL 17 (Docker)
```

Sens des dépendances : `Api → Infrastructure → Domain`. Jamais l'inverse. Le domaine ne connaît ni EF Core ni ASP.NET, ce qui permet de le tester sans base de données ni serveur.

| Projet | Rôle | Ce qu'on n'y met pas |
|---|---|---|
| `PosErp.Api` | Points d'entrée HTTP, DTO, validation, auth, gestion des erreurs | Règles métier complexes, SQL |
| `PosErp.Domain` | Entités, enums, invariants (total d'une vente, stock jamais négatif) | EF Core, ASP.NET |
| `PosErp.Infrastructure` | `DbContext`, configurations EF, migrations, accès aux données, génération de ticket | Controllers |
| `PosErp.Tests` | Tests unitaires du domaine, tests d'intégration de l'API | Une vraie base partagée |

## Le parcours d'une vente

Le parcours est décrit en BPMN dans [`diagrams/bpmn-pos.svg`](diagrams/bpmn-pos.svg) et l'annulation après paiement dans [`diagrams/bpmn-pos-annulation.svg`](diagrams/bpmn-pos-annulation.svg).

1. Le caissier crée un panier (`Sale` en statut `Draft`) et scanne les produits.
2. À chaque ajout, l'API vérifie le stock disponible, sans le décrémenter.
3. Le total est calculé dans le domaine : sous-total, TVA par ligne, remises, total.
4. Le caissier choisit un moyen de paiement, le paiement est traité (simulé au début).
5. Si le paiement est accepté, tout se fait **dans une seule transaction** :
   - la vente passe en `Paid`,
   - le paiement est enregistré,
   - le stock est décrémenté et les `StockMovement` sont créés.
6. Si une étape échoue, rollback complet : pas de vente à moitié enregistrée, pas de stock perdu.
7. Une fois la transaction validée, le ticket est généré avec un numéro unique et séquentiel, puis remis au client.
8. Une vente peut être annulée avant paiement (`Cancelled`, aucun mouvement de stock) ou après paiement : rôle autorisé, motif et auteur tracés, remboursement et réintégration du stock avec un mouvement `Cancellation` dans une transaction.

## Choix et raisons

| Choix | Pourquoi |
|---|---|
| PostgreSQL plutôt que SQL Server | Gratuit, portable, et tout le monde lance la même version avec Docker |
| EF Core | Migrations versionnées, requêtes typées, provider Npgsql mature |
| Découpage Api / Domain / Infrastructure | Domaine testable sans base ni HTTP, frontières claires pour trois personnes |
| React + TypeScript | Frontend modulaire, écosystème riche, séparation nette avec l'API C# |
| JWT + rôles (Admin, Caissier) | Autorisation simple et testable pour une application ERP |

## Sécurité

- Aucun secret dans le dépôt : `.env` en local, pas de vrai mot de passe dans `appsettings`.
- Toute entrée est validée côté API. Le frontend n'est pas une frontière de sécurité.
- Les rôles sont vérifiés côté API, pas seulement dans l'interface.
- La décrémentation du stock se fait dans une transaction, avec vérification de la disponibilité.
- Les montants sont stockés en `decimal`, jamais en `double`.

## Tests

- **Unitaires (domaine)** : calcul du total, TVA, remises, règles de stock.
- **Intégration (API)** : endpoints critiques (vente payée, stock décrémenté, annulation) avec `WebApplicationFactory`.
- **Frontend** : composants critiques (panier, paiement) avec Vitest, quand on aura le temps.
