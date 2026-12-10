/**
 * Utilitaires monétaires.
 *
 * Les montants sont manipulés en centimes (entiers) dans le panier pour éviter
 * les erreurs d'arrondi des nombres flottants. On ne reconvertit en euros qu'au
 * moment de l'affichage. Le backend utilise `decimal`, jamais `double`.
 */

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
