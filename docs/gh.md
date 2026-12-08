# Aide-mémoire gh

`gh` fait presque tout ce que fait github.com, mais ne remplace pas `git` (branches, commits, push) ni les outils de build (`dotnet`, `npm`).

Première utilisation sur une machine :

```powershell
gh auth login
```

## Cycle d'une tâche

```powershell
# issue
gh issue list
gh issue view 12
gh issue edit 12 --add-assignee @me

# branche et travail (git)
git checkout main ; git pull
git checkout -b feat/12-api-ventes
# ... code, commits ...
dotnet build ; dotnet test

# PR
git push -u origin HEAD
gh pr create --title "feat: API ventes (#12)" --body "Closes #12"
gh pr checks --watch

# merge (respecte la protection de main)
gh pr merge --merge --delete-branch
```

## Côté relecteur

```powershell
gh pr list
gh pr checkout 25      # récupère la PR localement pour tester
gh pr view 25
gh pr diff 25
gh pr review 25 --approve -b "OK pour moi"
gh pr review 25 --request-changes -b "le total ne gère pas la remise"
```

## Suivre la CI

```powershell
gh run list
gh run view <id>
gh run view <id> --log-failed
gh pr checks <numéro>
```

## Issues

```powershell
gh issue comment 12 -b "je bloque sur la migration"
gh issue close 12
gh issue list --assignee @me
gh issue list --label frontend
```

## Ce que gh ne fait pas

| Action | Outil |
|---|---|
| Créer une branche, commiter, pousser | `git` |
| Compiler et tester | `dotnet`, `npm` |
| Approuver sa propre PR | impossible, même sur le site |
