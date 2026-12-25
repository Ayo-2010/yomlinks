import type { Permission } from '~~/shared/types'

export interface AdminNavItem {
  group: string
  label: string
  to: string
  icon: string
  permission: Permission
}

/** Sidebar navigation for the admin portal. Items are filtered by the signed-in user's role. */
export const ADMIN_NAV: AdminNavItem[] = [
  { group: 'Overview', label: 'Dashboard', to: '/admin', icon: 'LayoutDashboard', permission: 'dashboard:view' },

  { group: 'Catalogue', label: 'Products', to: '/admin/products', icon: 'Package', permission: 'products:manage' },
  { group: 'Catalogue', label: 'Categories', to: '/admin/categories', icon: 'FolderTree', permission: 'categories:manage' },
  { group: 'Catalogue', label: 'Brands', to: '/admin/brands', icon: 'Tags', permission: 'brands:manage' },
  { group: 'Catalogue', label: 'Inventory', to: '/admin/inventory', icon: 'Warehouse', permission: 'inventory:manage' },

  { group: 'Service desk', label: 'Repairs', to: '/admin/repairs', icon: 'ClipboardList', permission: 'repairs:manage' },
  { group: 'Service desk', label: 'Services', to: '/admin/services', icon: 'Wrench', permission: 'services:manage' },

  { group: 'Sales & customers', label: 'Orders', to: '/admin/orders', icon: 'ShoppingCart', permission: 'orders:manage' },
  { group: 'Sales & customers', label: 'Enquiries', to: '/admin/enquiries', icon: 'MessageSquare', permission: 'enquiries:manage' },
  { group: 'Sales & customers', label: 'Customers', to: '/admin/customers', icon: 'Users', permission: 'customers:view' },
  { group: 'Sales & customers', label: 'Testimonials', to: '/admin/testimonials', icon: 'MessageSquareQuote', permission: 'testimonials:manage' },

  { group: 'Marketing', label: 'Promotions', to: '/admin/promotions', icon: 'Megaphone', permission: 'promotions:manage' },
  { group: 'Marketing', label: 'Website content', to: '/admin/content', icon: 'Newspaper', permission: 'content:manage' },

  { group: 'System', label: 'Settings', to: '/admin/settings', icon: 'Settings', permission: 'settings:manage' },
  { group: 'System', label: 'Admin users', to: '/admin/users', icon: 'UserCog', permission: 'users:manage' }
]

/** Resolve the page title (and optional parent link) shown in the admin top bar. */
export function adminSectionForPath(path: string): { title: string; parent?: { label: string; to: string } } {
  const rules: Array<{ re: RegExp; title: string; parent?: { label: string; to: string } }> = [
    { re: /^\/admin\/?$/, title: 'Dashboard' },
    { re: /^\/admin\/products\/new\/?$/, title: 'Add product', parent: { label: 'Products', to: '/admin/products' } },
    { re: /^\/admin\/products\/[^/]+\/?$/, title: 'Edit product', parent: { label: 'Products', to: '/admin/products' } },
    { re: /^\/admin\/products\/?$/, title: 'Products' },
    { re: /^\/admin\/categories\/?$/, title: 'Categories' },
    { re: /^\/admin\/brands\/?$/, title: 'Brands' },
    { re: /^\/admin\/inventory\/?$/, title: 'Inventory' },
    { re: /^\/admin\/services\/?$/, title: 'Services' },
    { re: /^\/admin\/repairs\/[^/]+\/?$/, title: 'Repair details', parent: { label: 'Repairs', to: '/admin/repairs' } },
    { re: /^\/admin\/repairs\/?$/, title: 'Repair requests' },
    { re: /^\/admin\/enquiries\/?$/, title: 'Enquiries' },
    { re: /^\/admin\/orders\/[^/]+\/?$/, title: 'Order details', parent: { label: 'Orders', to: '/admin/orders' } },
    { re: /^\/admin\/orders\/?$/, title: 'Orders' },
    { re: /^\/admin\/customers\/?$/, title: 'Customers' },
    { re: /^\/admin\/testimonials\/?$/, title: 'Testimonials' },
    { re: /^\/admin\/promotions\/?$/, title: 'Promotions' },
    { re: /^\/admin\/content\/?$/, title: 'Website content' },
    { re: /^\/admin\/settings\/?$/, title: 'Settings' },
    { re: /^\/admin\/users\/?$/, title: 'Admin users' }
  ]
  const hit = rules.find((r) => r.re.test(path))
  return hit ? { title: hit.title, parent: hit.parent } : { title: 'Admin' }
}

/** Initials for avatar chips, e.g. "Adaeze Okafor" → "AO". */
export function initialsOf(name: string | null | undefined): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!parts.length) return 'YL'
  return (parts[0]![0]! + (parts.length > 1 ? parts[parts.length - 1]![0]! : '')).toUpperCase()
}

/** Stock badge class from available stock and reorder level. */
export function stockBadgeClass(stock: number, minLevel: number): string {
  if (stock <= 0) return 'badge-red'
  if (stock <= minLevel) return 'badge-amber'
  return 'badge-green'
}

/** Human label for a stock level. */
export function stockLabel(stock: number, minLevel: number): string {
  if (stock <= 0) return 'Out of stock'
  if (stock <= minLevel) return 'Low stock'
  return 'In stock'
}
