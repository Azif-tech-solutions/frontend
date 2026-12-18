// Shared bits for the Invoicing pages (Generation, Delivery, Status & Payment,
// History) and the Debtors list. All of them read the live invoicing API and
// open a row in the Invoice Details page.
import AuthApi from '../../api/AuthApi.ts'
import CustomerApi from '../../api/CustomerApi.ts'

const authApi = new AuthApi()
const customerApi = new CustomerApi()

export const PAGE_SIZE = 50

export const INVOICE_STATUS = [
  { value: '', label: 'All' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ISSUED', label: 'Issued' },
  { value: 'PARTIALLY_PAID', label: 'Part paid' },
  { value: 'PAID', label: 'Paid' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'VOID', label: 'Void' },
]

export const SOURCE_TYPES = [
  { value: '', label: 'Any source' },
  { value: 'POS_SALE', label: 'POS sale' },
  { value: 'PRO_FORMA', label: 'Pro-forma' },
]

export const CUSTOMER_TYPES = [
  { value: '', label: 'Any customer type' },
  { value: 'NO_CREDIT_WALKIN', label: 'No credit / walk-in' },
  { value: 'ORDINARY_CUSTOMER', label: 'Ordinary customer' },
  { value: 'SPECIAL_CUSTOMER', label: 'Special customer' },
  { value: 'AUTHORISED_DEALER', label: 'Authorised dealer' },
]
export const CUSTOMER_TYPE_LABEL = Object.fromEntries(CUSTOMER_TYPES.filter((t) => t.value).map((t) => [t.value, t.label]))

export const DELIVERY_FILTER = [
  { value: '', label: 'All' },
  { value: 'SENT', label: 'Sent' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'NO_EMAIL', label: 'No email' },
  { value: 'NOT_SENT', label: 'Not sent' },
]

export const AGEING = [
  { value: '', label: 'All' },
  { value: 'NOT_DUE', label: 'Not yet due' },
  { value: 'WITHIN_30', label: '1–30 days' },
  { value: 'DAYS_31_60', label: '31–60 days' },
  { value: 'OVER_60', label: 'Over 60 days' },
]
export const AGEING_LABEL = Object.fromEntries(AGEING.filter((a) => a.value).map((a) => [a.value, a.label]))

/** Badge tone for the server's display status ("Paid", "Overdue", "Partially paid"…). */
export function statusTone(s) {
  const v = String(s || '').toUpperCase().replace(/\s+/g, '_')
  if (v.includes('VOID')) return 'neutral'
  if (v === 'PAID') return 'success'
  if (v.includes('PARTIAL')) return 'warning'
  if (v === 'OVERDUE') return 'danger'
  if (v === 'DRAFT') return 'neutral'
  return 'info'
}

/** Badge tone for a delivery label or code ("Sent", "FAILED", "No email on file"…). */
export function deliveryTone(s) {
  const v = String(s || '').toUpperCase()
  if (v.startsWith('SENT')) return 'success'
  if (v.startsWith('FAIL')) return 'danger'
  if (v.includes('EMAIL')) return 'warning'
  return 'neutral'
}

/** Open one invoice in the Invoice Details page. The id also goes in the URL. */
export function openInvoice(onNavigate, id) {
  if (!id || !onNavigate) return
  onNavigate({ id: 'invoicedetails', view: 'invoicedetails', label: 'Invoice Details', param: id, params: { invoiceId: id } })
}

// Pickers. Module-level so SearchableSelect doesn't refetch on every render.
export const searchShowrooms = async ({ q }) => {
  const res = await authApi.listLocations()
  const needle = (q || '').toLowerCase()
  return (res?.data || []).filter((l) => l.type === 'SHOWROOM' && (!needle || `${l.name} ${l.code}`.toLowerCase().includes(needle)))
}
export const searchCustomers = async ({ q }) => {
  const res = await customerApi.lookupCustomers({ q: q || undefined, limit: 30 })
  return res?.data || []
}
export const customerLabel = (c) => `${c.label || c.name}${c.code ? ` · ${c.code}` : ''}`

export { cleanQuery, usePagedList, useDebounced } from '../listing.js'
