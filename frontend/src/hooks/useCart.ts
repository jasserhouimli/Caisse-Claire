import { useCallback, useMemo, useState } from 'react'
import type { Product } from '../lib/catalog'
import {
  clampPercent,
  computeTotals,
  quantityInCart,
  toCartLine,
  type CartLine,
} from '../lib/cart'

export interface CartFeedback {
  type: 'error' | 'success'
  message: string
}

export function useCart() {
  const [lines, setLines] = useState<CartLine[]>([])
  const [feedback, setFeedback] = useState<CartFeedback | null>(null)

  const totals = useMemo(() => computeTotals(lines), [lines])
  const itemCount = useMemo(
    () => lines.reduce((sum, line) => sum + line.quantity, 0),
    [lines],
  )

  const addProduct = useCallback(
    (product: Product, quantity = 1) => {
      if (quantity <= 0) {
        return
      }

      const alreadyInCart = quantityInCart(lines, product.id)
      const available = product.stockQuantity - alreadyInCart

      if (available <= 0) {
        setFeedback({
          type: 'error',
          message: `Stock insuffisant pour « ${product.name} » (${product.stockQuantity} en stock).`,
        })
        return
      }

      const toAdd = Math.min(quantity, available)

      setFeedback(
        toAdd < quantity
          ? {
              type: 'error',
              message: `Quantité limitée à ${toAdd} pour « ${product.name} » (stock : ${product.stockQuantity}).`,
            }
          : { type: 'success', message: `« ${product.name} » ajouté au panier.` },
      )

      setLines((prev) => {
        const existing = prev.find((line) => line.productId === product.id)
        if (existing) {
          return prev.map((line) =>
            line.productId === product.id
              ? { ...line, quantity: line.quantity + toAdd }
              : line,
          )
        }
        return [...prev, toCartLine(product, toAdd)]
      })
    },
    [lines],
  )

  const setQuantity = useCallback(
    (productId: string, quantity: number) => {
      const line = lines.find((item) => item.productId === productId)
      if (!line) {
        return
      }

      if (quantity > line.stockQuantity) {
        setFeedback({
          type: 'error',
          message: `Stock insuffisant pour « ${line.name} » (${line.stockQuantity} disponible(s)).`,
        })
        setLines((prev) =>
          prev.map((item) =>
            item.productId === productId
              ? { ...item, quantity: item.stockQuantity }
              : item,
          ),
        )
        return
      }

      setLines((prev) =>
        prev.map((item) =>
          item.productId === productId
            ? { ...item, quantity: Math.max(1, Math.floor(quantity)) }
            : item,
        ),
      )
    },
    [lines],
  )

  const setDiscountPercent = useCallback((productId: string, percent: number) => {
    setLines((prev) =>
      prev.map((line) =>
        line.productId === productId
          ? { ...line, discountPercent: clampPercent(percent) }
          : line,
      ),
    )
  }, [])

  const removeProduct = useCallback((productId: string) => {
    setLines((prev) => prev.filter((line) => line.productId !== productId))
  }, [])

  const clear = useCallback(() => {
    setLines([])
    setFeedback(null)
  }, [])

  return {
    lines,
    totals,
    itemCount,
    feedback,
    addProduct,
    setQuantity,
    setDiscountPercent,
    removeProduct,
    clear,
  }
}
