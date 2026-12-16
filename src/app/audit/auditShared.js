// Shared bits for the Audit screens.
import AuthApi from '../../api/AuthApi.ts'
import TenantApi from '../../api/TenantApi.ts'

const authApi = new AuthApi()
const tenantApi = new TenantApi()

/** Modules the activity log records (the first part of an event type). */
export const MODULES = [
  { value: '', label: 'All modules' },
  { value: 'cashier', label: 'Cashier' },
  { value: 'invoicing', label: 'Invoicing' },
  { value: 'account', label: 'Account' },
  { value: 'inventory', label: 'Stock / inventory' },
  { value: 'showroom', label: 'Showroom' },
  { value: 'customers', label: 'Customers' },
  { value: 'communication', label: 'Commission' },
  { value: 'settings', label: 'Settings' },
  { value: 'security', label: 'Security' },
  { value: 'history', label: 'History & alerts' },
  { value: 'barcode', label: 'Barcode' },
  { value: 'platform', label: 'Documents' },
]
const MODULE_LABEL = Object.fromEntries(MODULES.filter((m) => m.value).map((m) => [m.value, m.label]))

const sentence = (s) => {
  const t = String(s || '').replace(/[-_]/g, ' ').trim()
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''
}

/** "cashier.sale.completed" → { module: "Cashier", action: "Sale completed" } */
export function describeEvent(eventType) {
  const [mod, ...rest] = String(eventType || '').split('.')
  return { module: MODULE_LABEL[mod] || sentence(mod), action: sentence(rest.join(' ')) || sentence(mod) }
}

export const recordTypeLabel = (t) => sentence(t) || '—'

/** Factories and showrooms the user can see, for location filters. */
export async function searchLocations({ q }) {
  const res = await authApi.listLocations()
  const list = res?.data || []
  const needle = (q || '').toLowerCase()
  return list
    .filter((l) => !needle || `${l.name} ${l.code}`.toLowerCase().includes(needle))
    .map((l) => ({ ...l, label: `${l.type === 'FACTORY' ? 'Factory' : 'Showroom'} · ${l.name}` }))
}

/** Company members, for "who did it" filters. */
export async function searchMembers({ q }) {
  const res = await tenantApi.getTenantMemberList({ q: q || undefined, page: 0, size: 50 })
  return (res?.data?.items || []).map((m) => ({ ...m, id: m.userId || m.id, label: m.displayName || m.email }))
}
