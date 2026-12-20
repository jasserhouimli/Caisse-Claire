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
# 1. Configuration locale (copie puis renseigne Jwt__Key)
Copy-Item .env.example .env

# 2. Base de données
docker compose up -d

# 3. Schéma de la base (migrations EF Core)
cd backend
dotnet ef database update --project src/PosErp.Infrastructure --startup-project src/PosErp.Api

# 4. API -> http://localhost:5140
cd backend
dotnet run --project src/PosErp.Api

# 5. Frontend -> http://localhost:5173
cd frontend
npm install
npm run dev
```

La commande `dotnet ef` demande l'outil une fois : `dotnet tool install --global dotnet-ef`.

Au premier démarrage en développement, le catalogue de démonstration (catégories, produits, stock initial) est inséré automatiquement, après la migration. Le seed est idempotent : relancer l'API n'ajoute rien.

La chaîne de connexion de dev est dans `backend/src/PosErp.Api/appsettings.Development.json`. L'API lit aussi le fichier `.env` à la racine (copie de `.env.example`) : identifiants Postgres pour Docker et clé de signature `Jwt__Key`. Sans `Jwt__Key`, l'API refuse de démarrer ; génère la valeur avec `[guid]::NewGuid()`.

L'authentification passe par `POST /api/auth/login` (email et mot de passe) et renvoie un JWT à envoyer en `Authorization: Bearer`. Les rôles `Admin` et `Caissier` sont portés par le jeton.

Aucun compte n'est créé automatiquement (pas de seed ni de compte de démo). Un administrateur gère les comptes via `/api/users` : création (`POST`), liste et détail (`GET`), activation/désactivation (`PATCH /{id}/status`). Le rôle par défaut à la création est `Caissier` (`Admin` doit être demandé explicitement). Un compte désactivé ne peut plus se connecter. Le premier compte `Admin` doit être provisionné hors API.

En développement, l'API autorise le frontend Vite (`http://localhost:5173`) via la section `Cors:AllowedOrigins` de `appsettings.json`, surchargeable avec `Cors__AllowedOrigins__0`.

Les tests d'intégration créent et migrent une base `poserp_test` sur le même serveur Postgres ; `POSERP_TEST_CONNECTION_STRING` permet de viser un autre serveur.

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
