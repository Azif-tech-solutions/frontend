// ExpensesReport.jsx — History › Expenses/Payment Reports (PRD 5.6.2)
// Running costs and petty-cash payments in a date range (GET /history/expenses,
// range required, at most 366 days). Only approved entries count toward totals.
import { useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { fmtDate, money, moneyShort } from '../utils.js'
import { periodRange, PERIOD_OPTIONS, matchPeriod } from '../periods.js'
import HistoryApi from '../../api/HistoryApi.ts'
import AccountApi from '../../api/AccountApi.ts'
import {
  PAGE_SIZE, usePagedList, useDebounced, searchLocations, sentence, FORBIDDEN_EMPTY,
} from '../listing.js'

const historyApi = new HistoryApi()
const accountApi = new AccountApi()
const fetchExpenses = (q) => historyApi.getExpensesHistory(q)
const searchCategories = async ({ q }) => {
  const res = await accountApi.lookupExpenseCategories(q)
  return res?.data || []
}

const METHODS = [
  { value: '', label: 'Any method' },
  { value: 'PETTY_CASH', label: 'Petty cash' },
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'CHEQUE', label: 'Cheque' },
]
const STATUSES = [
  { value: '', label: 'All' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'PENDING_APPROVAL', label: 'Pending' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'REVERSED', label: 'Reversed' },
]
const STATUS_TONE = { APPROVED: 'success', PENDING_APPROVAL: 'warning', REVERSED: 'neutral', REJECTED: 'danger', DECLINED: 'danger', VOIDED: 'neutral' }
const val = (e) => (e?.target ? e.target.value : e)

const MAX_DAYS = 366
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000)

export default function ExpensesReport({ leaf, moduleLabel, parentLabel }) {
  const initial = periodRange('month')
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState(null)
  const [location, setLocation] = useState(null)
  const [method, setMethod] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const q = useDebounced(search.trim())

  const dateError = !from || !to
    ? 'Pick both dates'
    : to < from ? 'Must be on or after From'
      : daysBetween(from, to) > MAX_DAYS ? `At most ${MAX_DAYS} days` : undefined

  const { data, items, summary: s, loading, forbidden } = usePagedList(
    fetchExpenses,
    { from, to, q, categoryId: category?.id, locationId: location?.id, method, status, page, size: PAGE_SIZE },
    'Could not load expenses',
    { enabled: !dateError },
  )
  const reset = (fn) => (v) => { setPage(0); fn(v) }
  const pageTotal = items.filter((r) => r.status === 'APPROVED').reduce((t, r) => t + (Number(r.amount) || 0), 0)

  const columns = [
    { key: 'date', label: 'Date', width: 120, render: (r) => (r.date ? fmtDate(r.date) : '—') },
    { key: 'ref', label: 'Reference', width: 120, mono: true, render: (r) => r.ref || '—' },
    { key: 'purpose', label: 'Purpose', width: 280, render: (r) => r.purpose || '—' },
    { key: 'category', label: 'Expense category', width: 190, render: (r) => r.category?.name || '—' },
    { key: 'payee', label: 'Paid to', width: 180 },
    { key: 'method', label: 'Method', width: 130, render: (r) => sentence(r.method) || '—' },
    { key: 'source', label: 'Recorded as', width: 140, render: (r) => sentence(r.source) || '—' },
    { key: 'approvedBy', label: 'Approved by', width: 150, render: (r) => r.approvedBy || '—' },
    { key: 'status', label: 'Status', width: 120, render: (r) => <Badge tone={STATUS_TONE[r.status] || 'neutral'}>{sentence(r.status)}</Badge> },
    { key: 'inputVat', label: 'Input VAT', width: 120, align: 'right', mono: true, render: (r) => money(r.inputVat) },
    { key: 'amount', label: 'Amount', width: 140, align: 'right', mono: true, render: (r) => money(r.amount) },
  ]

  const stats = [
    { label: 'Entries', value: String(data?.totalItems ?? 0) },
    { label: 'Approved total', value: moneyShort(s.approvedTotal ?? s.total ?? pageTotal), hint: s.approvedTotal == null && s.total == null ? 'this page' : undefined },
  ]
  if (s.inputVat != null) stats.push({ label: 'Input VAT', value: moneyShort(s.inputVat) })

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel].filter(Boolean)}
      title={leaf?.label || 'Expenses/Payment Reports'}
      icon={leaf?.icon || 'receipt'}
      description="Running costs and petty-cash payments recorded in the system, with date, category, amount and purpose. For monitoring operating costs, checking entries and reconciliation."
      stats={stats}
      columns={columns}
      rows={items.map((r, i) => ({ ...r, id: r.ref || `${r.date}-${i}` }))}
      tableTitle="Expenses and payments"
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Input label="Search" placeholder="Reference, payee or purpose" value={search} onChange={(e) => { setPage(0); setSearch(e.target.value) }} />
            <SearchableSelect label="Expense category" value={category} onChange={reset(setCategory)} fetcher={searchCategories} getOptionLabel={(c) => c.label || c.name} getOptionValue={(c) => c.id} placeholder="All categories" width={200} />
            <SearchableSelect label="Location" value={location} onChange={reset(setLocation)} fetcher={searchLocations} getOptionLabel={(l) => l.label || l.name} getOptionValue={(l) => l.id} placeholder="All locations" width={200} />
            <Select label="Method" options={METHODS} value={method} onChange={(e) => { setPage(0); setMethod(val(e)) }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Segmented options={PERIOD_OPTIONS} value={matchPeriod(from, to)} onChange={(p) => { const r = periodRange(p); setPage(0); setFrom(r.from); setTo(r.to) }} size="sm" />
            <Input label="From" type="date" value={from} onChange={(e) => { setPage(0); setFrom(e.target.value) }} />
            <Input label="To" type="date" value={to} onChange={(e) => { setPage(0); setTo(e.target.value) }} error={dateError} />
            <Segmented options={STATUSES} value={status} onChange={reset(setStatus)} size="sm" />
          </div>
        </div>
      }
      {...(forbidden ? FORBIDDEN_EMPTY : { emptyTitle: 'No expenses', emptyDescription: 'Nothing was paid out in this period for these filters.' })}
      footnote="Only approved entries count toward the totals. Running costs are recorded under Account › Payment/Running Cost and petty-cash payments under Account › Petty Cash."
    >
      {loading && <Loader label="Loading expenses…" />}
    </ReportShell>
  )
}
