# Planning

Trois personnes, une dizaine de semaines. Chacun a un domaine principal, mais on relit tous les PR et on s'entraide quand ça bloque. Le but est d'avoir une caisse qui marche à la fin, pas dix fonctionnalités à moitié faites.

## L'équipe

| Membre | Domaine | En pratique |
|---|---|---|
| Jasser Houimli | Backend et données | API, EF Core, PostgreSQL, auth, CI |
| Adem Jlassi | Frontend | React, écrans caisse et back-office |
| Adem Elouaer | Métier et qualité | Entités, calculs, transactions, ticket, tests |

On essaie aussi que chacun touche au front et au back sur au moins une story, pour ne pas être bloqué quand quelqu'un est absent.

## Étapes

| Semaines | Objectif |
|---|---|
| 1-2 | Socle : le projet tourne, la base est branchée, l'auth est en place |
| 3-4 | Catalogue : produits, catégories, stock, rôles |
| 5-6 | Caisse : scan, panier, totaux, remises |
| 7-8 | Paiement, vente, stock, ticket |
| 9-10 | Historique, rapports, tests, démo |

Dès les premières semaines, chacun doit avoir quelque chose à montrer. On évite de concentrer tout le visible à la fin.

## Todo list

### Jasser Houimli

- [x] Socle : solution .NET, app React, docker-compose, CI, docs
- [x] Dépôt GitHub et protection de `main`
- [x] DbContext et première migration EF Core
- [x] Seed : catégories, produits et stock initial
- [x] Identity + JWT, rôles Admin / Caissier
- [x] Gestion des comptes utilisateurs (Admin / Caissier) via l'API
- [ ] Clés étrangères vers `users` (`cashier_id`, `user_id`)
- [ ] API produits : CRUD et recherche par nom / code-barres
- [ ] API stock : réappro, seuil d'alerte, mouvements
- [ ] API rapports : ventes du jour, top produits
- [ ] Autorisation par rôle sur les endpoints
- [x] Provisionnement du premier compte Admin : promotion manuelle en base (#36)
- [ ] Vérifier que le compte est actif à chaque requête (#37)
- [ ] Limiter les tentatives de connexion au login (#38)
- [ ] Relecture des PR backend

### Adem Jlassi

- [x] Routage (React Router) et layout général
- [x] Client API et gestion des erreurs réseau
- [x] Écran de connexion
- [x] Écran caisse : scan/recherche, panier, totaux
- [x] Écran produits et stock (admin)
- [x] Écran de gestion des comptes et garde des routes par rôle (#43)
- [ ] Écran historique des ventes
- [ ] Écran rapport du jour
- [ ] Affichage et impression du ticket
- [ ] Relecture des PR frontend

### Adem Elouaer

- [x] Entités du domaine : Produit, Vente, LigneVente, Paiement, MouvementStock
- [ ] Calcul des totaux : sous-total, TVA par ligne, remises, avec tests unitaires
- [ ] Invariants : stock jamais négatif, vente payée immuable
- [ ] Service d'encaissement : transaction paiement → vente → stock
- [ ] API ventes : création, lignes, paiement, annulation
- [ ] Génération du ticket
- [ ] Tests d'intégration des endpoints critiques
- [ ] Jeu de données de démo (ventes) pour les rapports et la présentation
- [ ] Relecture des PR métier et tests

### Commun

- [ ] Point rapide le lundi (15 min)
- [ ] Relire les PR des deux autres
- [ ] Tenir le board à jour
- [ ] Mettre la doc à jour au fil de l'eau
- [ ] Préparer la démo finale

## Rythme de travail

- Une issue par tâche, assignée sur le board.
- Une branche par issue, une PR relue par un autre membre.
- Une branche qui dépasse 3-4 jours : on en parle avant qu'elle pourrisse.
- Fin de semaine : on merge ce qui est vert et on ajuste le plan.
- Chacun commit sous son compte, régulièrement. La fusion se fait en merge commit pour garder l'auteur de chaque commit.

Cette répartition n'est pas gravée dans le marbre : elle bougera selon les disponibilités et ce qui bloque. Une tâche qui n'est pas dans la liste est ajoutée avant d'être commencée, pour que le planning reste à jour.
