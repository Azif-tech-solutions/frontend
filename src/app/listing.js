// Shared helpers for pages that read a paged list endpoint: load a page when
// the filters change, debounce search boxes, and common pickers.
import { useEffect, useState } from 'react'
import { useStore } from './store.jsx'
import AuthApi from '../api/AuthApi.ts'
import CustomerApi from '../api/CustomerApi.ts'
import InventoryApi from '../api/InventoryApi.ts'
import TenantApi from '../api/TenantApi.ts'

const authApi = new AuthApi()
const customerApi = new CustomerApi()
const inventoryApi = new InventoryApi()
const tenantApi = new TenantApi()

export const PAGE_SIZE = 50

/** Drop empty filter values so they are not sent as "?status=". */
export function cleanQuery(q) {
  return Object.fromEntries(Object.entries(q).filter(([, v]) => v !== '' && v != null && v !== false))
}

const isForbidden = (e) => !!e && (e.status === 403 || /forbidden|permission/i.test(`${e.code || ''} ${e.message || ''}`))

/**
 * Load one page of a list endpoint whenever the query changes.
 * `fetcher` must be stable (module-level, or kept in state). Keeps the previous
 * page on screen while the next one loads; `reload()` fetches again.
 * A permission error is returned as `forbidden` instead of a toast, so the page
 * can say so in place of an empty table.
 */
export function usePagedList(fetcher, query, errorTitle, { enabled = true } = {}) {
  const { showToast } = useStore()
  const [nonce, setNonce] = useState(0)
  const key = JSON.stringify({ q: cleanQuery(query), nonce })
  const [state, setState] = useState({ key: null, data: null, error: null })

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    fetcher(JSON.parse(key).q)
      .then((res) => { if (!cancelled) setState({ key, data: res?.data ?? null, error: null }) })
      .catch((e) => {
        if (cancelled) return
        if (!isForbidden(e)) showToast(errorTitle, e.message, true)
        setState((s) => ({ key, data: s.data, error: e }))
      })
    return () => { cancelled = true }
  }, [key, fetcher, errorTitle, showToast, enabled])

  const data = state.data
  return {
    data,
    items: Array.isArray(data) ? data : data?.items || [],
    summary: data?.summary || {},
    loading: enabled && state.key !== key,
    error: state.error,
    forbidden: isForbidden(state.error),
    reload: () => setNonce((n) => n + 1),
  }
}

/** Debounce a text box so each keystroke doesn't hit the API. */
export function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

/** The empty-table text to show when the user lacks the permission. */
export const FORBIDDEN_EMPTY = {
  emptyTitle: 'No permission',
  emptyDescription: 'Your role does not have access to this report. Ask an administrator to grant it.',
}

// ── Pickers (module-level so SearchableSelect doesn't refetch every render) ──

export async function searchShowrooms({ q }) {
  const res = await authApi.listLocations()
  const needle = (q || '').toLowerCase()
  return (res?.data || []).filter((l) => l.type === 'SHOWROOM' && (!needle || `${l.name} ${l.code}`.toLowerCase().includes(needle)))
}

export async function searchFactories({ q }) {
  const res = await authApi.listLocations()
  const needle = (q || '').toLowerCase()
  return (res?.data || []).filter((l) => l.type === 'FACTORY' && (!needle || `${l.name} ${l.code}`.toLowerCase().includes(needle)))
}

/** Factories and showrooms, labelled by kind. */
export async function searchLocations({ q }) {
  const res = await authApi.listLocations()
  const needle = (q || '').toLowerCase()
  return (res?.data || [])
    .filter((l) => !needle || `${l.name} ${l.code}`.toLowerCase().includes(needle))
    .map((l) => ({ ...l, label: `${l.type === 'FACTORY' ? 'Factory' : 'Showroom'} · ${l.name}` }))
}

export async function searchCustomers({ q }) {
  const res = await customerApi.lookupCustomers({ q: q || undefined, limit: 30 })
  return res?.data || []
}

export async function searchDealers({ q }) {
  const res = await customerApi.lookupCustomers({ q: q || undefined, types: 'AUTHORISED_DEALER', limit: 30 })
  return res?.data || []
}

export const customerLabel = (c) => `${c.label || c.name}${c.code ? ` · ${c.code}` : ''}`

export async function searchMembers({ q }) {
  const res = await tenantApi.getTenantMemberList({ q: q || undefined, page: 0, size: 50 })
  return (res?.data?.items || []).map((m) => ({ ...m, id: m.userId || m.id, label: m.displayName || m.email }))
}

export async function searchStockItems({ q }) {
  const res = await inventoryApi.listStockItems(undefined, undefined, { q, size: 30 })
  return (res?.data?.items || []).map((i) => ({ ...i, label: `${i.name}${i.code ? ` · ${i.code}` : ''}${i.location?.name ? ` (${i.location.name})` : ''}` }))
}

/** "DEALER_FUNDS_TAMPERING" → "Dealer funds tampering". */
export const sentence = (s) => (s ? String(s).toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : '')
