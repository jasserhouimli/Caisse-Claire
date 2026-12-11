# Gestion de point de vente ERP

Application de caisse pour un point de vente, avec le back-office qui va avec : catalogue produits, stock, utilisateurs, historique des ventes et rapports.

Le parcours de vente est décrit dans [`docs/diagrams/bpmn-pos.svg`](docs/diagrams/bpmn-pos.svg) : un client se présente, le caissier scanne les articles, le stock est vérifié, le panier est confirmé, les totaux (TVA, remises) sont calculés, le paiement est traité, puis la vente est enregistrée, le stock décrémenté et le ticket généré.

## Fonctionnalités

- Caisse : scan ou recherche d'article, panier, remise, TVA, total
- Paiement en espèces ou par carte (simulation dans un premier temps)
- Enregistrement de la vente et décrément du stock dans une même transaction
- Ticket de caisse
- Gestion des produits, catégories et réapprovisionnement
- Deux rôles : administrateur et caissier
- Historique des ventes et rapport journalier

## Stack

| Couche | Techno |
|---|---|
| API | ASP.NET Core (.NET 10) |
| Base de données | PostgreSQL 17 + EF Core |
| Frontend | React 19 + TypeScript (Vite) |
| Tests | xUnit |
| CI | GitHub Actions |

## Lancer le projet

Il faut .NET 10, Node 24+ et Docker.

```powershell
# 1. Base de données
docker compose up -d

# 2. Schéma de la base (migrations EF Core)
cd backend
dotnet ef database update --project src/PosErp.Infrastructure --startup-project src/PosErp.Api

# 3. API -> http://localhost:5140
cd backend
dotnet run --project src/PosErp.Api

# 4. Frontend -> http://localhost:5173
cd frontend
npm install
npm run dev
```

La commande `dotnet ef` demande l'outil une fois : `dotnet tool install --global dotnet-ef`.

Au premier démarrage en développement, le catalogue de démonstration (catégories, produits, stock initial) est inséré automatiquement, après la migration. Le seed est idempotent : relancer l'API n'ajoute rien.

La chaîne de connexion de dev est dans `backend/src/PosErp.Api/appsettings.Development.json`. Pour changer les identifiants Postgres, copie `.env.example` en `.env`.

## Organisation du dépôt

```
backend/
  src/PosErp.Api             API REST, auth, configuration
  src/PosErp.Domain          entités et règles métier
  src/PosErp.Infrastructure  EF Core, migrations, accès aux données
  tests/PosErp.Tests         tests xUnit
frontend/                    application React
docs/                        architecture, modèle de données, user stories, planning
```

## L'équipe

| Membre | Rôle |
|---|---|
| **Jasser Houimli** | Backend, base de données, CI |
| **Adem Jlassi** | Frontend React |
| **Adem Elouaer** | Domaine métier, tests |

La répartition détaillée et la todo list sont dans [`docs/planning.md`](docs/planning.md).

## Documentation

- [Architecture](docs/architecture.md)
- [Modèle de données](docs/database.md)
- [User stories](docs/user-stories.md)
- [Planning et répartition](docs/planning.md)
- [Aide-mémoire gh](docs/gh.md)
- [Conventions Git](CONTRIBUTING.md)
