// Catalogue de démonstration aligné sur le seed backend (#27), en attendant l'API produits (#6).
export const CATEGORIES = [
  'Boissons',
  'Snacks',
  'Épicerie',
  'Frais',
  'Hygiène',
] as const

export type Category = (typeof CATEGORIES)[number]

export interface Product {
  id: string
  sku: string
  barcode: string | null
  name: string
  category: Category
  // Prix unitaire HT en euros.
  price: number
  // Fraction : 0.20 = 20 %.
  taxRate: number
  stockQuantity: number
  reorderLevel: number
  isActive: boolean
}

// Les seuils sont indicatifs : le seed backend laisse reorderLevel à 0 tant que l'API stock (#7) ne les gère pas.
export const mockProducts: Product[] = [
  {
    id: '9f1a1c00-0001-4a00-8000-000000000001',
    sku: 'BOI-COCA-33',
    barcode: '5449000000996',
    name: 'Coca-Cola 33 cl',
    category: 'Boissons',
    price: 1.2,
    taxRate: 0.2,
    stockQuantity: 48,
    reorderLevel: 12,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000002',
    sku: 'BOI-EAU-15',
    barcode: '8000500310427',
    name: 'Eau minérale 1,5 L',
    category: 'Boissons',
    price: 0.9,
    taxRate: 0.2,
    stockQuantity: 36,
    reorderLevel: 12,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000003',
    sku: 'BOI-JUS-1L',
    barcode: null,
    name: "Jus d'orange 1 L",
    category: 'Boissons',
    price: 2.1,
    taxRate: 0.2,
    stockQuantity: 24,
    reorderLevel: 12,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000004',
    sku: 'SNK-CHI-150',
    barcode: '3168930010505',
    name: 'Chips nature 150 g',
    category: 'Snacks',
    price: 1.8,
    taxRate: 0.2,
    stockQuantity: 30,
    reorderLevel: 10,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000005',
    sku: 'SNK-BAR-CHOC',
    barcode: null,
    name: 'Barre chocolat 45 g',
    category: 'Snacks',
    price: 0.95,
    taxRate: 0.2,
    stockQuantity: 60,
    reorderLevel: 10,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000006',
    sku: 'EPI-PAT-500',
    barcode: '8000500099447',
    name: 'Pâtes penne 500 g',
    category: 'Épicerie',
    price: 1.1,
    taxRate: 0.055,
    stockQuantity: 40,
    reorderLevel: 8,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000007',
    sku: 'EPI-RIZ-1K',
    barcode: null,
    name: 'Riz basmati 1 kg',
    category: 'Épicerie',
    price: 2.4,
    taxRate: 0.055,
    stockQuantity: 25,
    reorderLevel: 8,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000008',
    sku: 'EPI-CAF-250',
    barcode: '3017620422003',
    name: 'Café moulu 250 g',
    category: 'Épicerie',
    price: 3.5,
    taxRate: 0.055,
    stockQuantity: 20,
    reorderLevel: 22,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000009',
    sku: 'FRA-LAI-1L',
    barcode: '3168930010116',
    name: 'Lait demi-écrémé 1 L',
    category: 'Frais',
    price: 1.05,
    taxRate: 0.055,
    stockQuantity: 30,
    reorderLevel: 8,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000010',
    sku: 'FRA-YAO-X4',
    barcode: null,
    name: 'Yaourts nature x4',
    category: 'Frais',
    price: 1.6,
    taxRate: 0.055,
    stockQuantity: 22,
    reorderLevel: 8,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000011',
    sku: 'HYG-SAV-500',
    barcode: null,
    name: 'Savon liquide 500 ml',
    category: 'Hygiène',
    price: 2.2,
    taxRate: 0.2,
    stockQuantity: 18,
    reorderLevel: 6,
    isActive: true,
  },
  {
    id: '9f1a1c00-0001-4a00-8000-000000000012',
    sku: 'HYG-PAP-X6',
    barcode: '3168930010888',
    name: 'Papier toilette x6',
    category: 'Hygiène',
    price: 3.9,
    taxRate: 0.2,
    stockQuantity: 15,
    reorderLevel: 20,
    isActive: true,
  },
]

export function isLowStock(product: Product): boolean {
  return product.stockQuantity <= product.reorderLevel
}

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
