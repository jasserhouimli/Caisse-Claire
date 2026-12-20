# Gestion de point de vente ERP

Application de caisse pour un point de vente, avec le back-office qui va avec : catalogue produits, stock, utilisateurs, historique des ventes et rapports.

Le parcours de vente est décrit en BPMN 2.0 dans [`docs/diagrams/bpmn-pos.svg`](docs/diagrams/bpmn-pos.svg) : pools Client et Gestion de point de vente, lanes Caissier et Système de caisse, scan, contrôle du stock, panier, totaux (TVA, remises), choix et traitement du paiement, puis enregistrement transactionnel du paiement, de la vente et du stock, et ticket. L'annulation d'une vente payée est décrite dans [`docs/diagrams/bpmn-pos-annulation.svg`](docs/diagrams/bpmn-pos-annulation.svg). Les sources éditables (`.bpmn`) sont dans le même dossier.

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

Aucun compte n'est créé automatiquement (pas de seed ni de compte de démo). Un administrateur gère les comptes via `/api/users` : création (`POST`), liste et détail (`GET`), activation/désactivation (`PATCH /{id}/status`). Le rôle par défaut à la création est `Caissier` (`Admin` doit être demandé explicitement). Un compte désactivé ne peut plus se connecter. Le premier compte `Admin` se provisionne manuellement en base (voir ci-dessous).

### Premier compte Admin

Sur une base sans administrateur, le rôle `Admin` s'attribue à la main dans PostgreSQL, à partir d'un compte déjà présent dans `users` (le changement de rôle ne crée pas le compte ; son mot de passe doit être haché par Identity). Remplace l'email dans le filtre :

```sql
-- Crée le rôle Admin s'il manque
INSERT INTO roles (id, name, normalized_name, concurrency_stamp)
SELECT gen_random_uuid(), 'Admin', 'ADMIN', gen_random_uuid()::text
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE normalized_name = 'ADMIN');

-- Attribue le rôle Admin au compte
INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u
JOIN roles r ON r.normalized_name = 'ADMIN'
WHERE u.normalized_email = UPPER('admin@exemple.fr')
ON CONFLICT DO NOTHING;

-- Vérifie le compte et son rôle
SELECT u.email, u.full_name, u.is_active, r.name
FROM users u
JOIN user_roles ur ON ur.user_id = u.id
JOIN roles r ON r.id = ur.role_id
WHERE u.normalized_email = UPPER('admin@exemple.fr');
```

Le rôle étant porté par le jeton, reconnecte-toi ensuite pour obtenir un JWT avec `Admin`.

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
