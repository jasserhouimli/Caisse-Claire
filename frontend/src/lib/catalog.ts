/**
 * Catalogue de produits.
 *
 * Données de démonstration en attendant l'API produits (#6). La forme reprend
 * l'entité `Product` du domaine pour que le remplacement par un appel API soit
 * transparent.
 */

export interface Product {
  id: string
  sku: string
  barcode: string | null
  name: string
  /** Prix unitaire HT en euros. */
  price: number
  /** Taux de TVA en fraction : 0.20 = 20 %. */
  taxRate: number
  stockQuantity: number
  reorderLevel: number
  isActive: boolean
}

export const mockProducts: Product[] = [
  {
    id: '9f1a1c00-0001-4a00-8000-000000000001',
    sku: 'CAF-ESP',
    barcode: '3000000000017',
    name: 'Café expresso',
    price: 1.5,
    taxRate: 0.055,
    stockQuantity: 120,
    reorderLevel: 20,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000002',
    sku: 'CRO-BEU',
    barcode: '3000000000024',
    name: 'Croissant beurre',
    price: 1.2,
    taxRate: 0.055,
    stockQuantity: 60,
    reorderLevel: 15,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000003',
    sku: 'PAI-CHO',
    barcode: '3000000000031',
    name: 'Pain au chocolat',
    price: 1.4,
    taxRate: 0.055,
    stockQuantity: 45,
    reorderLevel: 15,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000004',
    sku: 'COC-33',
    barcode: '3000000000048',
    name: 'Coca-Cola 33cl',
    price: 1.8,
    taxRate: 0.2,
    stockQuantity: 80,
    reorderLevel: 24,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000005',
    sku: 'EAU-50',
    barcode: '3000000000055',
    name: 'Eau minérale 50cl',
    price: 1.0,
    taxRate: 0.055,
    stockQuantity: 100,
    reorderLevel: 30,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000006',
    sku: 'SAN-POU',
    barcode: '3000000000062',
    name: 'Sandwich poulet',
    price: 4.5,
    taxRate: 0.055,
    stockQuantity: 12,
    reorderLevel: 10,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000007',
    sku: 'CHI-NAT',
    barcode: '3000000000079',
    name: 'Chips nature',
    price: 2.2,
    taxRate: 0.2,
    stockQuantity: 0,
    reorderLevel: 10,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000008',
    sku: 'CHO-TAB',
    barcode: '3000000000086',
    name: 'Tablette chocolat',
    price: 2.8,
    taxRate: 0.055,
    stockQuantity: 35,
    reorderLevel: 10,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000009',
    sku: 'JUS-ORA',
    barcode: '3000000000093',
    name: "Jus d'orange 25cl",
    price: 2.1,
    taxRate: 0.2,
    stockQuantity: 50,
    reorderLevel: 12,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000010',
    sku: 'BAG-TRA',
    barcode: '3000000000109',
    name: 'Baguette tradition',
    price: 1.1,
    taxRate: 0.055,
    stockQuantity: 25,
    reorderLevel: 20,
    isActive: true,
  },
]

/**
 * Recherche par code-barres, SKU ou nom. Retourne au plus `limit` produits actifs.
 */
export function searchProducts(query: string, limit = 8): Product[] {
  const needle = query.trim().toLowerCase()
  if (!needle) {
    return []
  }

  return mockProducts
    .filter((product) => product.isActive)
    .filter(
      (product) =>
        product.name.toLowerCase().includes(needle) ||
        product.sku.toLowerCase().includes(needle) ||
        (product.barcode?.includes(needle) ?? false),
    )
    .slice(0, limit)
}
