import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useCart } from '../hooks/useCart'
import { searchProducts, type Product } from '../lib/catalog'
import { lineDiscountCents, lineSubtotalCents } from '../lib/cart'
import { eurToCents, formatCents } from '../lib/money'
import './CaissePage.css'

export function CaissePage() {
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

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

  useEffect(() => {
    searchRef.current?.focus()
  }, [])

  function addAndReset(product: Product) {
    addProduct(product)
    setQuery('')
    searchRef.current?.focus()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const needle = query.trim()
    if (!needle) {
      return
    }

    const exact = results.find(
      (product) =>
        product.barcode === needle ||
        product.sku.toLowerCase() === needle.toLowerCase(),
    )
    const target = exact ?? results[0]

    if (target) {
      addAndReset(target)
    }
  }

  return (
    <div className="caisse">
      <header className="caisse__header">
        <div>
          <h1 className="page__title">Caisse</h1>
          <p className="page__subtitle">
            Scannez ou recherchez un article pour l'ajouter au panier.
          </p>
        </div>
        <span className="caisse__count">
          {itemCount} article{itemCount > 1 ? 's' : ''}
        </span>
      </header>

      <div className="caisse__grid">
        <section className="caisse__panel" aria-label="Recherche de produit">
          <form role="search" onSubmit={handleSubmit}>
            <label className="caisse__label" htmlFor="scan">
              Scan / recherche
            </label>
            <input
              id="scan"
              ref={searchRef}
              className="caisse__input"
              type="text"
              autoComplete="off"
              placeholder="Code-barres, SKU ou nom…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </form>

          {query.trim() !== '' && (
            <ul className="caisse__results">
              {results.length === 0 && (
                <li className="caisse__empty">Aucun produit trouvé.</li>
              )}
              {results.map((product) => {
                const outOfStock = product.stockQuantity <= 0
                return (
                  <li key={product.id} className="caisse__result">
                    <button
                      type="button"
                      className="caisse__result-btn"
                      onClick={() => addAndReset(product)}
                      disabled={outOfStock}
                    >
                      <span className="caisse__result-name">{product.name}</span>
                      <span className="caisse__result-meta">
                        {product.sku} · {formatCents(eurToCents(product.price))}
                      </span>
                    </button>
                    <span
                      className={
                        outOfStock
                          ? 'caisse__stock caisse__stock--out'
                          : 'caisse__stock'
                      }
                    >
                      {outOfStock ? 'Rupture' : `Stock ${product.stockQuantity}`}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}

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
        </section>

        <section className="caisse__panel caisse__cart" aria-label="Panier">
          <h2 className="caisse__panel-title">Panier</h2>

          {lines.length === 0 ? (
            <p className="caisse__empty">Le panier est vide.</p>
          ) : (
            <>
              <ul className="cart">
                {lines.map((line) => {
                  const subtotal = lineSubtotalCents(line)
                  const discount = lineDiscountCents(line)
                  return (
                    <li key={line.productId} className="cart__line">
                      <div className="cart__info">
                        <span className="cart__name">{line.name}</span>
                        <span className="cart__unit">
                          {formatCents(line.unitPriceCents)} · TVA{' '}
                          {(line.taxRate * 100).toFixed(1)} %
                        </span>
                      </div>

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
                        <input
                          type="number"
                          min={1}
                          max={line.stockQuantity}
                          value={line.quantity}
                          onChange={(event) =>
                            setQuantity(line.productId, Number(event.target.value))
                          }
                          aria-label={`Quantité de ${line.name}`}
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

                      <div className="cart__discount">
                        <label htmlFor={`discount-${line.productId}`}>Remise</label>
                        <div>
                          <input
                            id={`discount-${line.productId}`}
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
                    </li>
                  )
                })}
              </ul>

              <dl className="totals">
                <div className="totals__row">
                  <dt>Sous-total</dt>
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
                  <dt>Total</dt>
                  <dd>{formatCents(totals.totalCents)}</dd>
                </div>
              </dl>

              <div className="caisse__actions">
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={clear}
                >
                  Vider le panier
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
    </div>
  )
}
