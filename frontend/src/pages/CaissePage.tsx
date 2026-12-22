import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useCart } from '../hooks/useCart'
import {
  CATEGORIES,
  isLowStock,
  mockProducts,
  searchProducts,
  type Category,
  type Product,
} from '../lib/catalog'
import { lineDiscountCents, lineSubtotalCents } from '../lib/cart'
import { eurToCents, formatCents } from '../lib/money'
import './CaissePage.css'

function formatTaxRate(taxRate: number): string {
  return `${(taxRate * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`
}

function stockTone(product: Product): 'out' | 'low' | 'ok' {
  if (product.stockQuantity <= 0) {
    return 'out'
  }
  return isLowStock(product) ? 'low' : 'ok'
}

function stockLabel(product: Product): string {
  const tone = stockTone(product)
  if (tone === 'out') {
    return 'Rupture'
  }
  if (tone === 'low') {
    return `Bas · ${product.stockQuantity}`
  }
  return `${product.stockQuantity} en stock`
}

export function CaissePage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | Category>('all')
  const [activeIndex, setActiveIndex] = useState(-1)
  const searchRef = useRef<HTMLInputElement>(null)
  const cartRef = useRef<HTMLElement>(null)

  const {
    lines,
    totals,
    itemCount,
    feedback,
    addProduct,
    setQuantity,
    setDiscountPercent,
    removeProduct,
    clear,
  } = useCart()

  const results = useMemo(() => searchProducts(query), [query])

  const catalog = useMemo(
    () => mockProducts.filter((product) => product.isActive),
    [],
  )

  const categoryCounts = useMemo(() => {
    const counts = new Map<Category, number>()
    for (const product of catalog) {
      counts.set(product.category, (counts.get(product.category) ?? 0) + 1)
    }
    return counts
  }, [catalog])

  const gridProducts = useMemo(
    () =>
      catalog.filter(
        (product) => category === 'all' || product.category === category,
      ),
    [catalog, category],
  )

  useEffect(() => {
    searchRef.current?.focus()
  }, [])

  useEffect(() => {
    if (activeIndex < 0) {
      return
    }
    const product = results[activeIndex]
    if (product) {
      document
        .getElementById(`scan-result-${product.id}`)
        ?.scrollIntoView({ block: 'nearest' })
    }
  }, [activeIndex, results])

  function addAndReset(product: Product) {
    addProduct(product)
    setQuery('')
    setActiveIndex(-1)
    searchRef.current?.focus()
  }

  function moveActive(step: 1 | -1) {
    if (results.length === 0) {
      return
    }

    let next = activeIndex === -1 ? (step === 1 ? -1 : 0) : activeIndex
    for (let i = 0; i < results.length; i++) {
      next = (next + step + results.length) % results.length
      if (results[next].stockQuantity > 0) {
        setActiveIndex(next)
        return
      }
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const needle = query.trim()
    if (!needle) {
      return
    }

    const highlighted = activeIndex >= 0 ? results[activeIndex] : undefined
    const exact = results.find(
      (product) =>
        product.barcode === needle ||
        product.sku.toLowerCase() === needle.toLowerCase(),
    )
    const target =
      highlighted ??
      exact ??
      results.find((product) => product.stockQuantity > 0) ??
      results[0]

    if (target) {
      addAndReset(target)
    }
  }

  const searching = query.trim() !== ''

  function scrollToCart() {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)')
      .matches
      ? 'auto'
      : 'smooth'
    cartRef.current?.scrollIntoView({ behavior, block: 'start' })
  }

  return (
    <div className="caisse">
      <header className="caisse__header">
        <div>
          <p className="caisse__eyebrow">Point de vente</p>
          <h1 className="page__title">Caisse</h1>
          <p className="page__subtitle">
            Scannez ou recherchez un article pour l'ajouter au panier.
          </p>
        </div>
      </header>

      <div className="caisse__grid">
        <section
          className="caisse__panel caisse__catalog"
          aria-label="Recherche et catalogue"
        >
          <form role="search" className="caisse__scan" onSubmit={handleSubmit}>
            <label className="caisse__label" htmlFor="scan">
              Scan / recherche
            </label>
            <div className="caisse__scan-field">
              <svg
                className="caisse__scan-icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  cx="11"
                  cy="11"
                  r="6.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
                <path
                  d="M16 16l4 4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              <input
                id="scan"
                ref={searchRef}
                className="caisse__input"
                type="text"
                autoComplete="off"
                placeholder="Code-barres, SKU ou nom…"
                value={query}
                role="combobox"
                aria-expanded={searching}
                aria-controls={searching ? 'scan-results' : undefined}
                aria-autocomplete="list"
                aria-activedescendant={
                  searching && activeIndex >= 0 && results[activeIndex]
                    ? `scan-result-${results[activeIndex].id}`
                    : undefined
                }
                onChange={(event) => {
                  setQuery(event.target.value)
                  setActiveIndex(-1)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault()
                    moveActive(1)
                  } else if (event.key === 'ArrowUp') {
                    event.preventDefault()
                    moveActive(-1)
                  } else if (event.key === 'Escape' && searching) {
                    event.preventDefault()
                    setQuery('')
                    setActiveIndex(-1)
                  }
                }}
              />
              {searching ? (
                <button
                  type="button"
                  className="caisse__scan-clear"
                  onClick={() => {
                    setQuery('')
                    setActiveIndex(-1)
                    searchRef.current?.focus()
                  }}
                  aria-label="Effacer la recherche"
                >
                  ✕
                </button>
              ) : (
                <kbd className="caisse__scan-key" aria-hidden="true">
                  Entrée
                </kbd>
              )}
            </div>
          </form>

          <div className="caisse__feedback" role="status" aria-live="polite">
            {feedback && (
              <p
                className={
                  feedback.type === 'error'
                    ? 'caisse__msg caisse__msg--error'
                    : 'caisse__msg caisse__msg--success'
                }
              >
                {feedback.message}
              </p>
            )}
          </div>

          {searching ? (
            <ul
              id="scan-results"
              className="caisse__results"
              role="listbox"
              aria-label="Résultats de recherche"
            >
              {results.length === 0 && (
                <li className="caisse__empty-result">
                  Aucun produit ne correspond à « {query.trim()} ».
                </li>
              )}
              {results.map((product, index) => {
                const outOfStock = product.stockQuantity <= 0
                const tone = stockTone(product)
                const active = index === activeIndex
                return (
                  <li key={product.id} role="presentation">
                    <button
                      type="button"
                      id={`scan-result-${product.id}`}
                      role="option"
                      aria-selected={active}
                      className={
                        active
                          ? 'caisse__result-btn caisse__result-btn--active'
                          : 'caisse__result-btn'
                      }
                      onClick={() => addAndReset(product)}
                      disabled={outOfStock}
                    >
                      <span className="caisse__result-main">
                        <span className="caisse__result-name">
                          {product.name}
                        </span>
                        <span className="caisse__result-meta">
                          {product.sku} · {formatCents(eurToCents(product.price))}{' '}
                          HT
                        </span>
                      </span>
                      <span className={`caisse__stock-pill caisse__stock-pill--${tone}`}>
                        {stockLabel(product)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <>
              <div className="caisse__catalog-head">
                <h2 className="caisse__section-title">Catalogue</h2>
                <span className="caisse__catalog-count">
                  {gridProducts.length} produit
                  {gridProducts.length > 1 ? 's' : ''}
                </span>
              </div>

              <div
                className="caisse__chips"
                role="group"
                aria-label="Filtrer par catégorie"
              >
                <button
                  type="button"
                  className={
                    category === 'all'
                      ? 'caisse__chip caisse__chip--active'
                      : 'caisse__chip'
                  }
                  aria-pressed={category === 'all'}
                  onClick={() => setCategory('all')}
                >
                  Toutes
                  <span>{catalog.length}</span>
                </button>
                {CATEGORIES.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className={
                      category === name
                        ? 'caisse__chip caisse__chip--active'
                        : 'caisse__chip'
                    }
                    aria-pressed={category === name}
                    onClick={() => setCategory(name)}
                  >
                    {name}
                    <span>{categoryCounts.get(name) ?? 0}</span>
                  </button>
                ))}
              </div>

              <div className="caisse__product-grid">
                {gridProducts.map((product) => {
                  const tone = stockTone(product)
                  const outOfStock = tone === 'out'
                  return (
                    <button
                      key={product.id}
                      type="button"
                      className="caisse__tile"
                      onClick={() => addAndReset(product)}
                      disabled={outOfStock}
                    >
                      <span className="caisse__tile-category">
                        {product.category}
                      </span>
                      <span className="caisse__tile-name">{product.name}</span>
                      <span className="caisse__tile-foot">
                        <strong className="caisse__tile-price">
                          {formatCents(eurToCents(product.price))}
                        </strong>
                        <span
                          className={`caisse__stock-pill caisse__stock-pill--${tone}`}
                        >
                          {stockLabel(product)}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </section>

        <section
          ref={cartRef}
          className="caisse__panel caisse__cart"
          aria-label="Panier"
        >
          <div className="caisse__cart-head">
            <h2 className="caisse__section-title">Panier</h2>
            <span className="caisse__count">
              {itemCount} article{itemCount > 1 ? 's' : ''}
            </span>
          </div>

          {lines.length === 0 ? (
            <div className="caisse__cart-empty">
              <svg
                className="caisse__cart-empty-icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  d="M4 5h2l2 10h10l2-7H7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="9" cy="19" r="1.4" fill="currentColor" />
                <circle cx="17" cy="19" r="1.4" fill="currentColor" />
              </svg>
              <p className="caisse__cart-empty-title">Panier vide</p>
              <p className="caisse__cart-empty-hint">
                Scannez un code-barres ou choisissez un produit dans le
                catalogue.
              </p>
            </div>
          ) : (
            <>
              <ul className="cart">
                {lines.map((line) => {
                  const subtotal = lineSubtotalCents(line)
                  const discount = lineDiscountCents(line)
                  return (
                    <li key={line.productId} className="cart__line">
                      <div className="cart__top">
                        <div className="cart__info">
                          <span className="cart__name">{line.name}</span>
                          <span className="cart__unit">
                            {formatCents(line.unitPriceCents)} HT · TVA{' '}
                            {formatTaxRate(line.taxRate)}
                          </span>
                        </div>
                        <div className="cart__amount">
                          <span>{formatCents(subtotal - discount)}</span>
                          {discount > 0 && (
                            <small>−{formatCents(discount)}</small>
                          )}
                        </div>
                        <button
                          type="button"
                          className="cart__remove"
                          onClick={() => removeProduct(line.productId)}
                          aria-label={`Retirer ${line.name} du panier`}
                        >
                          ✕
                        </button>
                      </div>

                      <div className="cart__controls">
                        <div className="cart__qty">
                          <button
                            type="button"
                            onClick={() =>
                              setQuantity(line.productId, line.quantity - 1)
                            }
                            disabled={line.quantity <= 1}
                            aria-label={`Réduire la quantité de ${line.name}`}
                          >
                            −
                          </button>
                          <CartQuantityInput
                            value={line.quantity}
                            max={line.stockQuantity}
                            label={`Quantité de ${line.name}`}
                            onChange={(quantity) =>
                              setQuantity(line.productId, quantity)
                            }
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setQuantity(line.productId, line.quantity + 1)
                            }
                            disabled={line.quantity >= line.stockQuantity}
                            aria-label={`Augmenter la quantité de ${line.name}`}
                          >
                            +
                          </button>
                        </div>

                        <label className="cart__discount">
                          <span>Remise</span>
                          <div>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step={1}
                              value={line.discountPercent}
                              onChange={(event) =>
                                setDiscountPercent(
                                  line.productId,
                                  Number(event.target.value),
                                )
                              }
                            />
                            <span>%</span>
                          </div>
                        </label>
                      </div>
                    </li>
                  )
                })}
              </ul>

              <dl className="totals">
                <div className="totals__row">
                  <dt>Sous-total HT</dt>
                  <dd>{formatCents(totals.subtotalCents)}</dd>
                </div>
                <div className="totals__row">
                  <dt>Remise</dt>
                  <dd>−{formatCents(totals.discountCents)}</dd>
                </div>
                <div className="totals__row">
                  <dt>TVA</dt>
                  <dd>{formatCents(totals.taxCents)}</dd>
                </div>
                <div className="totals__row totals__row--total">
                  <dt>Total TTC</dt>
                  <dd>{formatCents(totals.totalCents)}</dd>
                </div>
              </dl>

              <div className="caisse__actions">
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={clear}
                >
                  Vider
                </button>
                <button
                  type="button"
                  className="btn btn--primary"
                  disabled
                  title="Le paiement arrive avec l'issue #14"
                >
                  Encaisser
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      {lines.length > 0 && (
        <button
          type="button"
          className="caisse__cart-jump"
          onClick={scrollToCart}
        >
          <span>
            {itemCount} article{itemCount > 1 ? 's' : ''} ·{' '}
            {formatCents(totals.totalCents)} TTC
          </span>
          <span className="caisse__cart-jump-cta">Voir le panier ↓</span>
        </button>
      )}
    </div>
  )
}

interface CartQuantityInputProps {
  value: number
  max: number
  label: string
  onChange: (quantity: number) => void
}

function CartQuantityInput({
  value,
  max,
  label,
  onChange,
}: CartQuantityInputProps) {
  const [draft, setDraft] = useState<string | null>(null)

  function commit() {
    if (draft === null) {
      return
    }

    const parsed = Number(draft)
    setDraft(null)
    if (draft.trim() === '' || !Number.isFinite(parsed)) {
      return
    }
    if (parsed !== value) {
      onChange(parsed)
    }
  }

  return (
    <input
      type="number"
      min={1}
      max={max}
      value={draft ?? String(value)}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.currentTarget.blur()
        }
      }}
      aria-label={label}
    />
  )
}
