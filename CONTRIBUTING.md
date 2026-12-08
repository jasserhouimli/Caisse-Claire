# Conventions de travail

## Git

- Une personne, un compte GitHub, ses propres commits.
- `main` est protégée : pull request et relecture obligatoires avant de merger.
- Une branche par sujet : `feat/us-03-panier`, `fix/stock-negatif`, `docs/readme`.
- Commits au format [Conventional Commits](https://www.conventionalcommits.org/fr/) :

```
feat(pos): calcul du total avec TVA (#12)
fix(stock): refuser une quantité négative (#18)
test(ventes): couvrir l'annulation d'une vente (#21)
```

- Petits commits fréquents : un commit = une idée.
- Fusion en **merge commit** (pas de squash), pour garder les commits de chacun.

## Cycle d'une tâche

1. S'assigner l'issue et la déplacer en "In progress" sur le board.
2. Partir de `main` à jour (`git pull`) et créer sa branche : `feat/<numéro>-<sujet>`.
3. Coder avec de petits commits : `feat(pos): calcul du total (#12)`.
4. Avant de pousser : `dotnet build`, `dotnet test`, et `npm run build` si le frontend est touché.
5. Pousser la branche et ouvrir la PR avec `Closes #<numéro>` : ce qui a été fait, comment c'est testé, une capture si c'est un écran.
6. Attendre la CI verte et la relecture d'un autre membre.
7. Répondre aux remarques avec de nouveaux commits.
8. Merger en merge commit et supprimer la branche. L'issue se ferme automatiquement.
9. Mettre à jour la doc si besoin et passer la carte en "Done".

## Travailler ensemble

- Une issue par tâche, assignée sur le board.
- Une nouveauté qui n'était pas prévue (tâche, endpoint, table, écran) s'ajoute au planning et au board avant d'être commencée, pas après.
- Petites PR, moins de 400 lignes si possible.
- Relecture sous 24 h. On commente le code, jamais la personne.
- Personne ne pousse du code qu'il ne sait pas expliquer.
- Une branche ne vit pas plus de 3-4 jours : si elle bloque, on demande de l'aide.
- Le contrat d'API est défini avant de coder une story, pour que le front et le back avancent en parallèle.
- `git pull` sur `main` avant de commencer la journée.
- Désaccord technique : on en parle en direct, pas dans un fil GitHub.

## Avant de merger

- `dotnet build` et `dotnet test` passent
- `npm run build` passe si le frontend est touché
- les nouveaux comportements sont testés
- pas de secret dans le code (mot de passe, token, vraie chaîne de connexion)
- la doc est à jour si quelque chose change côté usage
