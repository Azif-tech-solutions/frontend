import { useCallback, useEffect, useState } from 'react'
import { Button } from '../../ds/components/core/Button.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { Panel } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDate, money, moneyShort } from '../utils.js'
import CustomerApi from '../../api/CustomerApi.js'
import ShowroomApi from '../../api/ShowroomApi.js'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import CashierApi from '../../api/CashierApi.jsx'

const customerApi = new CustomerApi()
const showroomApi = new ShowroomApi()
const cashierApi = new CashierApi()

const CONFIG = {
  distributors: {
    kind: 'DISTRIBUTORS',
    type: 'AUTHORISED_DEALER',
    who: 'Distributor',
    title: 'Customers/Distributors — Distributors',
    description: 'Authorised dealer activity: quantities supplied and how each sale was paid.',
  },
  nocredit: {
    kind: 'NO_CREDIT',
    type: 'NO_CREDIT_WALKIN',
    who: 'Walk-in customer',
    title: 'Customers/Distributors — No Credit Customers',
    description: 'Sales to walk-in customers, who hold no credit line with the company.',
  },
  special: {
    kind: 'SPECIAL',
    type: 'SPECIAL_CUSTOMER',
    who: 'Special customer',
    title: 'Customers/Distributors — Special Customer',
    description: 'Contractors and project customers who draw against a deposit.',
  },
}

const val = (e) => (e?.target ? e.target.value : e)
const sum = (rows, key) => rows.reduce((n, r) => n + Number(r[key] || 0), 0)

// local date as YYYY-MM-DD
const isoDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const today = () => isoDate(new Date())
const monthStart = () => {
  const d = new Date()
  return isoDate(new Date(d.getFullYear(), d.getMonth(), 1))
}

function ActivityReport({ leaf, moduleLabel, parentLabel, kind }) {
  const cfg = CONFIG[kind] || CONFIG.distributors
  const { showToast, factories } = useStore()
  const [customer, setCustomer] = useState(null)
  const [place, setPlace] = useState(null)
  const [from, setFrom] = useState(monthStart)
  const [to, setTo] = useState(today)
  const validRange = Boolean(from && to && from <= to)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showrooms, setShowrooms] = useState([])

  useEffect(() => {
    showroomApi
      .listShowrooms({ status: ['ACTIVE'] })
      .then((r) => setShowrooms(r?.data?.items || []))
      .catch((e) => showToast('Could not load showrooms', e.message, true))
  }, [showToast])

  const fetchCustomers = useCallback(
    async ({ q }) => {
      const params = { page: 0, size: 20, type: [cfg.type] }
      if (q) params.q = q
      const res = await customerApi.listCustomers(params)
      return res?.data?.items || []
    },
    [cfg.type]
  )

  const fetchPlaces = useCallback(
    async ({ q }) =>
      [
        ...factories.map((f) => ({ id: f.id, name: f.name, label: `Factory · ${f.name}` })),
        ...showrooms.map((s) => ({ id: s.id, name: s.name, label: `Showroom · ${s.name}` })),
      ].filter((p) => p.name.toLowerCase().includes(q.toLowerCase())),
    [factories, showrooms]
  )

  useEffect(() => {
    setData(null)
    if (!from || !to || from > to) {
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    const req = { kind: cfg.kind, from, to }
    if (customer?.id) req.customerId = customer.id
    if (place?.id) req.locationId = place.id
    cashierApi
      .getCustomerActivity(req)
      .then((res) => !cancelled && setData(res?.data || null))
      .catch((e) => !cancelled && showToast('Could not load customer activity', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [cfg.kind, customer?.id, place?.id, from, to, showToast])

  const rows = (data?.rows || []).map((r, i) => ({ ...r, id: r.sale?.id || i }))

  const number = (key, label) => ({
    key, label, width: 110, align: 'right', mono: true, render: (r) => fmt(r[key] || 0),
  })
  const amount = (key, label) => ({
    key, label, width: 150, align: 'right', mono: true, render: (r) => money(r[key] || 0),
  })
  const moneyKeys = ['value', 'cash', 'pos', 'transfer', 'wallet', 'deposit', 'onAccount']

  const columns = [
    { key: 'date', label: 'Date', width: 130, render: (r) => (r.date ? fmtDate(r.date) : '—') },
    { key: 'saleRef', label: 'Sale', width: 120, mono: true, render: (r) => r.saleRef || r.sale?.ref || '—' },
    { key: 'invoiceNumber', label: 'Invoice', width: 120, mono: true, render: (r) => r.invoiceNumber || '—' },
    {
      key: 'customerName', label: cfg.who, width: 220,
      render: (r) => {
        const name = r.customer?.name || r.customerName || '—'
        return r.customer?.code ? `${name} (${r.customer.code})` : name
      },
    },
    { key: 'status', label: 'Status', width: 120, render: (r) => r.sale?.status || '—' },
    number('items', 'Items'),
    number('units', 'Units'),
    amount('value', 'Value'),
    amount('cash', 'Cash'),
    amount('pos', 'POS'),
    amount('transfer', 'Fund transfer'),
    amount('wallet', 'Wallet'),
    amount('deposit', 'Deposit'),
    amount('onAccount', 'On account'),
    { key: 'waybills', label: 'Waybills', width: 160, mono: true, render: (r) => r.waybills?.join(', ') || '—' },
  ]

  const totals = rows.length
    ? {
        date: 'Total',
        items: fmt(sum(rows, 'items')),
        units: fmt(sum(rows, 'units')),
        ...Object.fromEntries(moneyKeys.map((k) => [k, money(sum(rows, k))])),
      }
    : undefined

  return (
    <>
      {loading && <Loader overlay label="Loading activity…" />}
      <ReportShell
        wide
        crumbs={[moduleLabel, parentLabel]}
        title={leaf?.label || cfg.title}
        icon={leaf?.icon}
        description={cfg.description}
        filters={[]}
        filterValues={{}}
        onFilterChange={() => {}}
        stats={[
          { label: 'Transactions', value: fmt(data?.transactions || 0) },
          { label: 'Units supplied', value: fmt(data?.units || 0) },
          { label: 'Transaction value', value: moneyShort(data?.value || 0) },
          { label: 'Average transaction', value: money(data?.averageTransaction || 0) },
        ]}
        columns={columns}
        rows={rows}
        totals={totals}
        tableTitle={`${cfg.who} activity`}
        emptyTitle="No activity found"
        emptyDescription={
          validRange
            ? 'Change the customer, location or dates.'
            : 'Choose both dates, with From on or before To.'
        }
      >
        <Panel title="Filters">
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <SearchableSelect label={cfg.who} value={customer} onChange={setCustomer}
              fetcher={fetchCustomers} placeholder="All customers" width={260} />
            <SearchableSelect label="Location" value={place} onChange={setPlace}
              fetcher={fetchPlaces} getOptionLabel={(o) => o.label} placeholder="All locations" />
            <Input label="From" type="date" value={from} onChange={(e) => setFrom(val(e))} />
            <Input label="To" type="date" value={to} onChange={(e) => setTo(val(e))} />
            <Button variant="ghost" onClick={() => {
              setCustomer(null)
              setPlace(null)
              setFrom(monthStart())
              setTo(today())
            }}>
              Clear
            </Button>
          </div>
        </Panel>
      </ReportShell>
    </>
  )
}

// the key resets filters and data when switching between the three reports
export default function CustomersComprehensive({ kind = 'distributors', ...props }) {
  return <ActivityReport key={kind} kind={kind} {...props} />
}