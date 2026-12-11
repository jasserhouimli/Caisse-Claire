import type { Product } from './catalog'
import { eurToCents } from './money'

// Montants en centimes, comme dans money.ts. discountPercent est une remise en
// pourcentage (0 à 100) : le backend stockera une remise en montant (SaleLine.LineDiscount).
export interface CartLine {
  productId: string
  sku: string
  barcode: string | null
  name: string
  unitPriceCents: number
  // Fraction : 0.055, 0.20…
  taxRate: number
  quantity: number
  discountPercent: number
  stockQuantity: number
}

export interface CartTotals {
  subtotalCents: number
  discountCents: number
  taxCents: number
  totalCents: number
}

export function toCartLine(product: Product, quantity = 1): CartLine {
  return {
    productId: product.id,
    sku: product.sku,
    barcode: product.barcode,
    name: product.name,
    unitPriceCents: eurToCents(product.price),
    taxRate: product.taxRate,
    quantity,
    discountPercent: 0,
    stockQuantity: product.stockQuantity,
  }
}

export function clampPercent(percent: number): number {
  if (Number.isNaN(percent)) {
    return 0
  }
  return Math.min(100, Math.max(0, percent))
}

export function lineSubtotalCents(line: CartLine): number {
  return line.unitPriceCents * line.quantity
}

export function lineDiscountCents(line: CartLine): number {
  return Math.round((lineSubtotalCents(line) * clampPercent(line.discountPercent)) / 100)
}

export function quantityInCart(lines: CartLine[], productId: string): number {
  return lines
    .filter((line) => line.productId === productId)
    .reduce((sum, line) => sum + line.quantity, 0)
}

// Modèle à confirmer avec #10 : prix HT, remise sur la base taxable, TVA par ligne arrondie.
export function computeTotals(lines: CartLine[]): CartTotals {
  let subtotalCents = 0
  let discountCents = 0
  let taxCents = 0

  for (const line of lines) {
    const lineSubtotal = lineSubtotalCents(line)
    const lineDiscount = lineDiscountCents(line)
    const taxableBase = lineSubtotal - lineDiscount

    subtotalCents += lineSubtotal
    discountCents += lineDiscount
    taxCents += Math.round(taxableBase * line.taxRate)
  }

  return {
    subtotalCents,
    discountCents,
    taxCents,
    totalCents: subtotalCents - discountCents + taxCents,
  }
}
