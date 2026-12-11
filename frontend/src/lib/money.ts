// Montants en centimes (entiers) dans le panier : pas d'erreur d'arrondi flottant,
// reconverti en euros à l'affichage seulement. Le backend utilise decimal, jamais double.

const currencyFormatter = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
})

export function eurToCents(amount: number): number {
  return Math.round(amount * 100)
}

export function centsToEur(cents: number): number {
  return cents / 100
}

export function formatCents(cents: number): string {
  return currencyFormatter.format(cents / 100)
}
