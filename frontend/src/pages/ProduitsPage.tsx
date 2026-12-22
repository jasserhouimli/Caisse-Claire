import { useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useEscapeKey } from '../hooks/useEscapeKey'
import {
  CATEGORIES,
  isLowStock,
  mockProducts,
  type Category,
  type Product,
} from '../lib/catalog'
import { eurToCents, formatCents } from '../lib/money'
import './ProduitsPage.css'

interface ProductInput {
  name: string
  sku: string
  barcode: string | null
  category: Category
  price: number
  taxRate: number
  stockQuantity: number
  reorderLevel: number
  isActive: boolean
}

const TAX_RATES = [
  { value: 0.055, label: '5,5 %' },
  { value: 0.2, label: '20 %' },
]

function formatTaxRate(taxRate: number): string {
  return `${(taxRate * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`
}

const CATEGORY_TINTS: Record<Category, string> = {
  Boissons: 'blue',
  Snacks: 'amber',
  Épicerie: 'green',
  Frais: 'rose',
  Hygiène: 'violet',
}

export function ProduitsPage() {
  const [products, setProducts] = useState<Product[]>(mockProducts)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | Category>('all')
  const [lowOnly, setLowOnly] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [restocking, setRestocking] = useState<Product | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const stats = useMemo(() => {
    const activeCount = products.filter((product) => product.isActive).length
    const outCount = products.filter((product) => product.stockQuantity === 0).length
    const lowCount = products.filter(
      (product) => product.stockQuantity > 0 && isLowStock(product),
    ).length
    const stockValueCents = products
      .filter((product) => product.isActive)
      .reduce(
        (sum, product) => sum + eurToCents(product.price) * product.stockQuantity,
        0,
      )
    const categoryCounts = new Map<Category, number>()
    for (const product of products) {
      categoryCounts.set(
        product.category,
        (categoryCounts.get(product.category) ?? 0) + 1,
      )
    }
    return {
      activeCount,
      outCount,
      lowCount,
      reorderCount: lowCount + outCount,
      stockValueCents,
      categoryCounts,
    }
  }, [products])

  const visibleProducts = useMemo(() => {
    const needle = query.trim().toLowerCase()

    return products.filter((product) => {
      if (category !== 'all' && product.category !== category) {
        return false
      }
      if (lowOnly && !isLowStock(product)) {
        return false
      }
      if (!needle) {
        return true
      }
      return (
        product.name.toLowerCase().includes(needle) ||
        product.sku.toLowerCase().includes(needle) ||
        (product.barcode?.includes(needle) ?? false)
      )
    })
  }, [products, query, category, lowOnly])

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(product: Product) {
    setEditing(product)
    setFormOpen(true)
  }

  function saveProduct(input: ProductInput) {
    if (editing) {
      setProducts((prev) =>
        prev.map((product) =>
          product.id === editing.id
            ? { ...product, ...input, stockQuantity: product.stockQuantity }
            : product,
        ),
      )
      setFeedback(`« ${input.name} » mis à jour.`)
    } else {
      setProducts((prev) => [...prev, { ...input, id: crypto.randomUUID() }])
      setFeedback(`« ${input.name} » ajouté au catalogue.`)
    }

    setFormOpen(false)
    setEditing(null)
  }

  function restock(product: Product, quantity: number) {
    setProducts((prev) =>
      prev.map((item) =>
        item.id === product.id
          ? { ...item, stockQuantity: item.stockQuantity + quantity }
          : item,
      ),
    )
    setFeedback(
      `Stock de « ${product.name} » : +${quantity} (${product.stockQuantity + quantity} au total).`,
    )
    setRestocking(null)
  }

  return (
    <div className="produits">
      <header className="produits__header">
        <div>
          <p className="produits__eyebrow">Catalogue</p>
          <h1 className="page__title">Produits et stock</h1>
          <p className="page__subtitle">
            Suivez les quantités, les seuils d'alerte et le réapprovisionnement.
          </p>
        </div>
        <button
          type="button"
          className="produits__btn produits__btn--primary"
          onClick={openCreate}
        >
          <span aria-hidden="true">+</span> Nouveau produit
        </button>
      </header>

      {feedback && (
        <div className="produits__feedback" role="status">
          <span>{feedback}</span>
          <button
            type="button"
            className="produits__feedback-close"
            onClick={() => setFeedback(null)}
            aria-label="Masquer le message"
          >
            ✕
          </button>
        </div>
      )}

      <section className="produits__stats" aria-label="Synthèse du stock">
        <article className="stat-card">
          <div className="stat-card__top">
            <span className="stat-card__label">Produits actifs</span>
            <span className="stat-card__icon stat-card__icon--accent" aria-hidden="true">
              <PackageIcon />
            </span>
          </div>
          <strong className="stat-card__value">{stats.activeCount}</strong>
          <span className="stat-card__hint">
            sur {products.length} au catalogue
          </span>
        </article>
        <article className="stat-card">
          <div className="stat-card__top">
            <span className="stat-card__label">Valeur du stock (HT)</span>
            <span className="stat-card__icon" aria-hidden="true">
              <EuroIcon />
            </span>
          </div>
          <strong className="stat-card__value">
            {formatCents(stats.stockValueCents)}
          </strong>
          <span className="stat-card__hint">prix de vente × quantité</span>
        </article>
        <article className="stat-card stat-card--warning">
          <div className="stat-card__top">
            <span className="stat-card__label">Stock bas</span>
            <span className="stat-card__icon stat-card__icon--warning" aria-hidden="true">
              <AlertIcon />
            </span>
          </div>
          <strong className="stat-card__value">{stats.lowCount}</strong>
          <span className="stat-card__hint">seuil de réappro atteint</span>
        </article>
        <article className="stat-card stat-card--danger">
          <div className="stat-card__top">
            <span className="stat-card__label">Ruptures</span>
            <span className="stat-card__icon stat-card__icon--danger" aria-hidden="true">
              <XCircleIcon />
            </span>
          </div>
          <strong className="stat-card__value">{stats.outCount}</strong>
          <span className="stat-card__hint">quantité à zéro</span>
        </article>
      </section>

      {stats.reorderCount > 0 && (
        <div className="produits__alert" role="status">
          <span>
            <strong>{stats.reorderCount}</strong>{' '}
            {stats.reorderCount > 1
              ? 'produits sont à réapprovisionner.'
              : 'produit est à réapprovisionner.'}
          </span>
          <button
            type="button"
            className="produits__btn produits__btn--ghost produits__btn--small"
            onClick={() => setLowOnly((value) => !value)}
          >
            {lowOnly ? 'Voir tout le catalogue' : 'Voir les produits concernés'}
          </button>
        </div>
      )}

      <section className="produits__panel" aria-label="Liste des produits">
        <div className="produits__toolbar">
          <div className="produits__search">
            <svg
              className="produits__search-icon"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                cx="11"
                cy="11"
                r="7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M20 20l-3.5-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <input
              className="produits__input produits__input--search"
              type="search"
              placeholder="Rechercher par nom, SKU ou code-barres…"
              aria-label="Rechercher un produit"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query !== '' && (
              <button
                type="button"
                className="produits__search-clear"
                onClick={() => setQuery('')}
                aria-label="Effacer la recherche"
              >
                ✕
              </button>
            )}
          </div>

          <button
            type="button"
            className={[
              'produits__toggle',
              lowOnly ? 'produits__toggle--active' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-pressed={lowOnly}
            onClick={() => setLowOnly((value) => !value)}
          >
            <span className="produits__toggle-dot" aria-hidden="true" />
            Stock bas uniquement
          </button>

          <span className="produits__count" aria-live="polite">
            {visibleProducts.length === products.length
              ? `${products.length} produits`
              : `${visibleProducts.length} sur ${products.length}`}
          </span>
        </div>

        <div
          className="produits__chips"
          role="group"
          aria-label="Filtrer par catégorie"
        >
          <button
            type="button"
            className={[
              'produits__chip',
              category === 'all' ? 'produits__chip--active' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-pressed={category === 'all'}
            onClick={() => setCategory('all')}
          >
            Toutes
            <span className="produits__chip-count">{products.length}</span>
          </button>
          {CATEGORIES.map((name) => (
            <button
              key={name}
              type="button"
              className={[
                'produits__chip',
                category === name ? 'produits__chip--active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-pressed={category === name}
              onClick={() => setCategory(name)}
            >
              {name}
              <span className="produits__chip-count">
                {stats.categoryCounts.get(name) ?? 0}
              </span>
            </button>
          ))}
        </div>

        {visibleProducts.length === 0 ? (
          <div className="produits__empty">
            <p>Aucun produit ne correspond à ces filtres.</p>
            <button
              type="button"
              className="produits__btn produits__btn--ghost produits__btn--small"
              onClick={() => {
                setQuery('')
                setCategory('all')
                setLowOnly(false)
              }}
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="produits__table-wrap">
            <table className="produits__table">
              <thead>
                <tr>
                  <th scope="col">Produit</th>
                  <th scope="col">Catégorie</th>
                  <th scope="col" className="produits__num">
                    Prix HT
                  </th>
                  <th scope="col">TVA</th>
                  <th scope="col">Stock</th>
                  <th scope="col">
                    <span className="produits__sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleProducts.map((product) => {
                  const low = isLowStock(product)
                  const out = product.stockQuantity === 0

                  return (
                    <tr
                      key={product.id}
                      className={
                        product.isActive
                          ? undefined
                          : 'produits__row--inactive'
                      }
                    >
                      <td>
                        <div className="produits__product">
                          <span
                            className={`produits__avatar produits__avatar--${CATEGORY_TINTS[product.category]}`}
                            aria-hidden="true"
                          >
                            {product.name.slice(0, 1).toUpperCase()}
                          </span>
                          <div>
                            <span className="produits__name">
                              {product.name}
                            </span>
                            <span className="produits__meta">
                              {product.sku}
                              {product.barcode ? ` · ${product.barcode}` : ''}
                              {product.isActive ? '' : ' · inactif'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="produits__category">
                          {product.category}
                        </span>
                      </td>
                      <td className="produits__num">
                        {formatCents(eurToCents(product.price))}
                      </td>
                      <td className="produits__muted">
                        {formatTaxRate(product.taxRate)}
                      </td>
                      <td>
                        <div className="produits__stock-cell">
                          <span
                            className={[
                              'produits__stock',
                              out
                                ? 'produits__stock--out'
                                : low
                                  ? 'produits__stock--low'
                                  : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                          >
                            {product.stockQuantity}
                          </span>
                          <span className="produits__stock-note">
                            {out
                              ? 'Rupture'
                              : low
                                ? 'Bas'
                                : `seuil ${product.reorderLevel}`}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="produits__actions">
                          <button
                            type="button"
                            className="produits__action"
                            onClick={() => setRestocking(product)}
                          >
                            Réapprovisionner
                          </button>
                          <button
                            type="button"
                            className="produits__action"
                            onClick={() => openEdit(product)}
                          >
                            Modifier
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="produits__note">
        Données locales alignées sur le seed backend, en attendant l'API
        produits (#6) et l'API stock (#7).
      </p>

      {formOpen && (
        <ProductForm
          product={editing}
          products={products}
          onSubmit={saveProduct}
          onCancel={() => {
            setFormOpen(false)
            setEditing(null)
          }}
        />
      )}

      {restocking && (
        <RestockDialog
          product={restocking}
          onSubmit={(quantity) => restock(restocking, quantity)}
          onCancel={() => setRestocking(null)}
        />
      )}
    </div>
  )
}

function PackageIcon() {
  return (
    <IconBase>
      <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
      <path d="M4 7.5 12 12l8-4.5M12 12v9" />
    </IconBase>
  )
}

function EuroIcon() {
  return (
    <IconBase>
      <circle cx="12" cy="12" r="9" />
      <path d="M15 8.5a4 4 0 1 0 0 7M8 11h5M8 13.5h5" />
    </IconBase>
  )
}

function AlertIcon() {
  return (
    <IconBase>
      <path d="M12 4 3.5 19h17L12 4Z" />
      <path d="M12 10v4M12 16.8v.2" />
    </IconBase>
  )
}

function XCircleIcon() {
  return (
    <IconBase>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </IconBase>
  )
}

function IconBase({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

interface ProductFormProps {
  product: Product | null
  products: Product[]
  onSubmit: (input: ProductInput) => void
  onCancel: () => void
}

function ProductForm({ product, products, onSubmit, onCancel }: ProductFormProps) {
  const [name, setName] = useState(product?.name ?? '')
  const [sku, setSku] = useState(product?.sku ?? '')
  const [barcode, setBarcode] = useState(product?.barcode ?? '')
  const [category, setCategory] = useState<Category>(product?.category ?? 'Boissons')
  const [price, setPrice] = useState(product ? String(product.price) : '')
  const [taxRate, setTaxRate] = useState(String(product?.taxRate ?? 0.2))
  const [stockQuantity, setStockQuantity] = useState(
    product ? String(product.stockQuantity) : '',
  )
  const [reorderLevel, setReorderLevel] = useState(
    product ? String(product.reorderLevel) : '',
  )
  const [isActive, setIsActive] = useState(product?.isActive ?? true)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEscapeKey(onCancel)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors: Record<string, string> = {}
    const trimmedName = name.trim()
    const trimmedSku = sku.trim()
    const trimmedBarcode = barcode.trim()
    const parsedPrice = Number(price)
    const parsedStock = Number(stockQuantity)
    const parsedReorder = Number(reorderLevel)

    if (!trimmedName) {
      nextErrors.name = 'Le nom est obligatoire.'
    }
    if (!trimmedSku) {
      nextErrors.sku = 'Le SKU est obligatoire.'
    } else if (
      products.some(
        (item) =>
          item.id !== product?.id &&
          item.sku.toLowerCase() === trimmedSku.toLowerCase(),
      )
    ) {
      nextErrors.sku = 'Ce SKU est déjà utilisé.'
    }
    if (
      trimmedBarcode &&
      products.some(
        (item) => item.id !== product?.id && item.barcode === trimmedBarcode,
      )
    ) {
      nextErrors.barcode = 'Ce code-barres est déjà utilisé.'
    }
    if (price.trim() === '' || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      nextErrors.price = 'Indiquez un prix HT positif.'
    }
    if (
      stockQuantity.trim() === '' ||
      !Number.isInteger(parsedStock) ||
      parsedStock < 0
    ) {
      nextErrors.stockQuantity = 'Indiquez une quantité entière positive.'
    }
    if (
      reorderLevel.trim() === '' ||
      !Number.isInteger(parsedReorder) ||
      parsedReorder < 0
    ) {
      nextErrors.reorderLevel = 'Indiquez un seuil entier positif.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    onSubmit({
      name: trimmedName,
      sku: trimmedSku,
      barcode: trimmedBarcode === '' ? null : trimmedBarcode,
      category,
      price: parsedPrice,
      taxRate: Number(taxRate),
      stockQuantity: parsedStock,
      reorderLevel: parsedReorder,
      isActive,
    })
  }

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
    >
      <form className="modal__panel" onSubmit={handleSubmit}>
        <header className="modal__header">
          <div>
            <h2 id="product-form-title" className="modal__title">
              {product ? 'Modifier le produit' : 'Nouveau produit'}
            </h2>
            <p className="modal__subtitle">
              {product
                ? 'Le stock se modifie via le réapprovisionnement.'
                : 'Le produit sera ajouté au catalogue local.'}
            </p>
          </div>
          <button
            type="button"
            className="modal__close"
            onClick={onCancel}
            aria-label="Fermer"
          >
            ✕
          </button>
        </header>

        <div className="form-grid">
          <label className="produits__field form-grid__wide">
            <span>Nom</span>
            <input
              className="produits__input"
              type="text"
              value={name}
              autoFocus
              aria-invalid={Boolean(errors.name)}
              onChange={(event) => setName(event.target.value)}
            />
            {errors.name && <span className="field__error">{errors.name}</span>}
          </label>

          <label className="produits__field">
            <span>SKU</span>
            <input
              className="produits__input"
              type="text"
              value={sku}
              aria-invalid={Boolean(errors.sku)}
              onChange={(event) => setSku(event.target.value)}
            />
            {errors.sku && <span className="field__error">{errors.sku}</span>}
          </label>

          <label className="produits__field">
            <span>Code-barres</span>
            <input
              className="produits__input"
              type="text"
              value={barcode}
              aria-invalid={Boolean(errors.barcode)}
              onChange={(event) => setBarcode(event.target.value)}
            />
            {errors.barcode && (
              <span className="field__error">{errors.barcode}</span>
            )}
          </label>

          <label className="produits__field">
            <span>Catégorie</span>
            <select
              className="produits__input"
              value={category}
              onChange={(event) => setCategory(event.target.value as Category)}
            >
              {CATEGORIES.map((nameOption) => (
                <option key={nameOption} value={nameOption}>
                  {nameOption}
                </option>
              ))}
            </select>
          </label>

          <label className="produits__field">
            <span>Prix HT (€)</span>
            <input
              className="produits__input"
              type="number"
              min="0"
              step="0.01"
              value={price}
              aria-invalid={Boolean(errors.price)}
              onChange={(event) => setPrice(event.target.value)}
            />
            {errors.price && <span className="field__error">{errors.price}</span>}
          </label>

          <label className="produits__field">
            <span>TVA</span>
            <select
              className="produits__input"
              value={taxRate}
              onChange={(event) => setTaxRate(event.target.value)}
            >
              {TAX_RATES.map((rate) => (
                <option key={rate.value} value={String(rate.value)}>
                  {rate.label}
                </option>
              ))}
            </select>
          </label>

          <label className="produits__field">
            <span>{product ? 'Stock actuel' : 'Stock initial'}</span>
            <input
              className="produits__input"
              type="number"
              min="0"
              step="1"
              value={stockQuantity}
              disabled={Boolean(product)}
              aria-invalid={Boolean(errors.stockQuantity)}
              onChange={(event) => setStockQuantity(event.target.value)}
            />
            {errors.stockQuantity && (
              <span className="field__error">{errors.stockQuantity}</span>
            )}
          </label>

          <label className="produits__field">
            <span>Seuil de réappro.</span>
            <input
              className="produits__input"
              type="number"
              min="0"
              step="1"
              value={reorderLevel}
              aria-invalid={Boolean(errors.reorderLevel)}
              onChange={(event) => setReorderLevel(event.target.value)}
            />
            {errors.reorderLevel && (
              <span className="field__error">{errors.reorderLevel}</span>
            )}
          </label>

          <label className="produits__check form-grid__wide">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            Produit actif (visible en caisse)
          </label>
        </div>

        <footer className="modal__actions">
          <button
            type="button"
            className="produits__btn produits__btn--ghost"
            onClick={onCancel}
          >
            Annuler
          </button>
          <button type="submit" className="produits__btn produits__btn--primary">
            {product ? 'Enregistrer' : 'Créer le produit'}
          </button>
        </footer>
      </form>
    </div>
  )
}

interface RestockDialogProps {
  product: Product
  onSubmit: (quantity: number) => void
  onCancel: () => void
}

function RestockDialog({ product, onSubmit, onCancel }: RestockDialogProps) {
  const [quantity, setQuantity] = useState('')
  const [error, setError] = useState('')

  useEscapeKey(onCancel)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = Number(quantity)

    if (quantity.trim() === '' || !Number.isInteger(parsed) || parsed <= 0) {
      setError('Indiquez une quantité entière strictement positive.')
      return
    }

    onSubmit(parsed)
  }

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="restock-title"
    >
      <form
        className="modal__panel modal__panel--compact"
        onSubmit={handleSubmit}
      >
        <header className="modal__header">
          <div>
            <h2 id="restock-title" className="modal__title">
              Réapprovisionner
            </h2>
            <p className="modal__subtitle">{product.name}</p>
          </div>
          <button
            type="button"
            className="modal__close"
            onClick={onCancel}
            aria-label="Fermer"
          >
            ✕
          </button>
        </header>

        <div className="restock-summary">
          <span>Stock actuel</span>
          <strong>{product.stockQuantity}</strong>
          <span className="restock-summary__arrow" aria-hidden="true">
            →
          </span>
          <span>Nouveau stock</span>
          <strong>
            {product.stockQuantity + (Number.isInteger(Number(quantity)) ? Math.max(0, Number(quantity)) : 0)}
          </strong>
        </div>

        <label className="produits__field">
          <span>Quantité à ajouter</span>
          <input
            className="produits__input"
            type="number"
            min="1"
            step="1"
            autoFocus
            value={quantity}
            aria-invalid={Boolean(error)}
            onChange={(event) => {
              setQuantity(event.target.value)
              setError('')
            }}
          />
          {error && <span className="field__error">{error}</span>}
        </label>

        <footer className="modal__actions">
          <button
            type="button"
            className="produits__btn produits__btn--ghost"
            onClick={onCancel}
          >
            Annuler
          </button>
          <button type="submit" className="produits__btn produits__btn--primary">
            Ajouter au stock
          </button>
        </footer>
      </form>
    </div>
  )
}
