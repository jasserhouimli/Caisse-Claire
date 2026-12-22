import { useReducer } from 'react'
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

interface CartState {
  lines: CartLine[]
  feedback: CartFeedback | null
}

type CartAction =
  | { type: 'add'; product: Product; quantity: number }
  | { type: 'setQuantity'; productId: string; quantity: number }
  | { type: 'setDiscount'; productId: string; percent: number }
  | { type: 'remove'; productId: string }
  | { type: 'clear' }

const initialState: CartState = { lines: [], feedback: null }

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const { product, quantity } = action
      const requested = Math.floor(quantity)
      if (!Number.isFinite(quantity) || requested <= 0) {
        return state
      }

      const alreadyInCart = quantityInCart(state.lines, product.id)
      const available = product.stockQuantity - alreadyInCart

      if (available <= 0) {
        return {
          ...state,
          feedback: {
            type: 'error',
            message: `Stock insuffisant pour « ${product.name} » (${product.stockQuantity} en stock).`,
          },
        }
      }

      const toAdd = Math.min(requested, available)
      const feedback: CartFeedback =
        toAdd < requested
          ? {
              type: 'error',
              message: `Quantité limitée à ${toAdd} pour « ${product.name} » (stock : ${product.stockQuantity}).`,
            }
          : {
              type: 'success',
              message: `« ${product.name} » ajouté au panier.`,
            }

      const exists = state.lines.some((line) => line.productId === product.id)
      const lines = exists
        ? state.lines.map((line) =>
            line.productId === product.id
              ? { ...line, quantity: line.quantity + toAdd }
              : line,
          )
        : [...state.lines, toCartLine(product, toAdd)]

      return { lines, feedback }
    }

    case 'setQuantity': {
      const line = state.lines.find((item) => item.productId === action.productId)
      if (!line || !Number.isFinite(action.quantity)) {
        return state
      }

      if (action.quantity > line.stockQuantity) {
        return {
          lines: state.lines.map((item) =>
            item.productId === action.productId
              ? { ...item, quantity: item.stockQuantity }
              : item,
          ),
          feedback: {
            type: 'error',
            message: `Stock insuffisant pour « ${line.name} » (${line.stockQuantity} disponible(s)).`,
          },
        }
      }

      return {
        ...state,
        lines: state.lines.map((item) =>
          item.productId === action.productId
            ? { ...item, quantity: Math.max(1, Math.floor(action.quantity)) }
            : item,
        ),
      }
    }

    case 'setDiscount':
      return {
        ...state,
        lines: state.lines.map((line) =>
          line.productId === action.productId
            ? { ...line, discountPercent: clampPercent(action.percent) }
            : line,
        ),
      }

    case 'remove':
      return {
        ...state,
        lines: state.lines.filter((line) => line.productId !== action.productId),
      }

    case 'clear':
      return initialState
  }
}

export function useCart() {
  const [state, dispatch] = useReducer(cartReducer, initialState)
  const { lines, feedback } = state

  const totals = computeTotals(lines)
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0)

  function addProduct(product: Product, quantity = 1) {
    dispatch({ type: 'add', product, quantity })
  }

  function setQuantity(productId: string, quantity: number) {
    dispatch({ type: 'setQuantity', productId, quantity })
  }

  function setDiscountPercent(productId: string, percent: number) {
    dispatch({ type: 'setDiscount', productId, percent })
  }

  function removeProduct(productId: string) {
    dispatch({ type: 'remove', productId })
  }

  function clear() {
    dispatch({ type: 'clear' })
  }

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
