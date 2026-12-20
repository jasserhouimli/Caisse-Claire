# User stories

Ce qu'on veut que l'application sache faire, vu du côté utilisateur. Les critères servent de définition du "fini" pour chaque story.

Priorités : **M** = indispensable, **S** = si on a le temps, **C** = plus tard.

Le parcours de caisse (US-01 à US-07) est décrit dans [`diagrams/bpmn-pos.svg`](diagrams/bpmn-pos.svg) ; l'annulation après paiement l'est dans [`diagrams/bpmn-pos-annulation.svg`](diagrams/bpmn-pos-annulation.svg). Les stories de back-office (US-08 à US-10) ne sont pas dans ces diagrammes.

## US-01 · Scanner ou rechercher un produit (M)

*En tant que caissier, je scanne un code-barres ou je tape un nom pour ajouter un article au panier.*

- Le champ de scan a le focus au chargement de l'écran caisse.
- La recherche marche par code-barres, SKU ou nom.
- Le résultat affiche nom, prix et stock disponible.
- Entrée ou un clic ajoute l'article au panier.

## US-02 · Vérifier le stock (M)

*En tant que caissier, je suis averti si un produit est indisponible, pour ne pas vendre un article en rupture.*

- Un produit à stock 0 ne peut pas être ajouté, avec un message clair.
- Une quantité supérieure au stock est refusée ou limitée, avec un message clair.
- Le stock n'est **pas** décrémenté avant le paiement.
- Un article indisponible peut être retiré du panier.

## US-03 · Gérer le panier et les totaux (M)

*En tant que caissier, je modifie les lignes et je vois le total, la TVA et les remises avant de payer.*

- Chaque ligne affiche produit, quantité, prix unitaire et remise.
- Modifier la quantité ou supprimer une ligne met à jour les totaux.
- Sous-total, TVA, remises par ligne et total sont affichés séparément.
- Les calculs sont couverts par des tests unitaires.

## US-04 · Payer (M)

*En tant que caissier, j'encaisse en espèces ou par carte pour finaliser la vente.*

- Moyens proposés : espèces, carte (simulation au début).
- Paiement refusé : on propose un autre moyen ou on annule.
- Paiement accepté : la vente passe en payée.

## US-05 · Enregistrer la vente et le stock (M)

*En tant que caissier, je veux que la vente payée soit enregistrée et le stock mis à jour, de façon fiable.*

- Paiement, vente et décrément du stock sont atomiques (une transaction).
- En cas d'erreur, aucune décrémentation partielle.
- Un mouvement de stock de type `Sale` est créé par ligne vendue.

## US-06 · Ticket de caisse (M)

*En tant que caissier, je génère et remets le ticket au client.*

- Le ticket contient numéro, date, caissier, lignes, TVA, total et moyen de paiement.
- Le numéro est unique et séquentiel.
- Impression directe ou export PDF.

## US-07 · Annuler une vente (S)

*En tant que caissier ou administrateur, je peux annuler une vente en cours ou après une erreur.*

- Avant paiement : la vente passe en `Cancelled`, le stock ne bouge pas.
- Après paiement : réservé aux rôles autorisés, avec réintégration du stock et traçabilité (motif, auteur).

## US-08 · Gérer produits et stock (M)

*En tant qu'administrateur, je gère le catalogue et le réapprovisionnement.*

- CRUD produit : SKU, code-barres, nom, prix, TVA, catégorie, actif/inactif.
- Réapprovisionnement : ajout de quantité et mouvement `Restock`.
- Alerte visuelle quand le stock passe sous le seuil.

## US-09 · Gérer les utilisateurs (M)

*En tant qu'administrateur, je gère les comptes et les rôles.*

- Créer ou désactiver un utilisateur.
- Rôles : `Admin`, `Caissier`.
- Un caissier n'accède ni aux écrans ni aux endpoints d'administration.

## US-10 · Historique et rapports (S)

*En tant qu'administrateur, je consulte les ventes et les chiffres du jour.*

- Liste des ventes filtrable par date et caissier.
- Détail d'une vente avec ses lignes et paiements.
- Rapport du jour : chiffre d'affaires, nombre de ventes, top produits.
