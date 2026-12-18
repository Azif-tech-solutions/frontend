import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { Panel, MetaRow } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmtDate, money, moneyShort } from '../utils.js'
import ReportApi from '../../api/ReportApi.js'
import CustomerApi from '../../api/CustomerApi.js'
import ShowroomApi from '../../api/ShowroomApi.js'

const reportApi = new ReportApi()
const customerApi = new CustomerApi()
const showroomApi = new ShowroomApi()

const PRODUCT_LIMIT = 50

const TYPES = [
  { value: '', label: 'All types' },
  { value: 'AUTHORISED_DEALER', label: 'Authorised Dealer' },
  { value: 'SPECIAL_CUSTOMER', label: 'Special Customer' },
  { value: 'ORDINARY_CUSTOMER', label: 'Ordinary Customer' },
  { value: 'NO_CREDIT_WALKIN', label: 'No Credit / Walk-in' },
]

const pretty = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())

const val = (e) => (e?.target ? e.target.value : e?.value ?? e)
const date = (d) => (d ? fmtDate(d) : '—')
const num = (n) => Number(n || 0).toLocaleString()
const cash = (n) => money(Number(n || 0))
const movement = (m) => `${cash(m?.amount)} (${num(m?.count)})`

const grid = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
  gap: '0 32px',
}

const muted = { padding: 8, color: 'var(--text-muted)' }

function SearchableSelect({
  label,
  value,
  onChange,
  fetcher,
  getOptionLabel = (o) => o.name,
  getOptionValue = (o) => o.id,
  placeholder = 'Search…',
  width = 240,
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [options, setOptions] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pos, setPos] = useState(null)
  const containerRef = useRef(null)
  const menuRef = useRef(null)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 300)
    return () => clearTimeout(t)
  }, [q])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setLoading(true)
    setError('')
    fetcher({ q: debounced })
      .then((items) => !cancelled && setOptions(items || []))
      .catch((e) => !cancelled && setError(e.message || 'Could not load options'))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [open, debounced, fetcher])

  // keep the floating menu under the field
  useLayoutEffect(() => {
    if (!open) {
      setPos(null)
      return
    }
    const update = () => {
      const r = containerRef.current.getBoundingClientRect()
      setPos({ top: r.bottom + 4, left: r.left, width: r.width })
    }
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function handleClick(e) {
      if (containerRef.current?.contains(e.target)) return
      if (menuRef.current?.contains(e.target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  return (
    <div ref={containerRef} style={{ position: 'relative', width }}>
      <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', marginBottom: 6 }}>
        {label}
      </div>
      <div
        onClick={() => setOpen((v) => !v)}
        style={{
          minHeight: 'var(--field-h)',
          padding: '6px 12px',
          background: 'var(--surface-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-control)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          font: 'var(--type-body)',
          color: value ? 'var(--text-strong)' : 'var(--text-muted)',
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {value ? getOptionLabel(value) : placeholder}
        </span>
        {value && (
          <button
            type="button"
            aria-label="Clear"
            onClick={(e) => {
              e.stopPropagation()
              onChange(null)
            }}
            style={{
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              padding: 0,
              fontSize: 16,
              lineHeight: 1,
            }}
          >
            ×
          </button>
        )}
      </div>

      {open &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              width: pos.width,
              boxSizing: 'border-box',
              zIndex: 1000,
              background: 'var(--surface-card)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-control)',
              boxShadow: 'var(--shadow-md)',
              padding: 10,
            }}
          >
            <Input
              autoFocus
              placeholder="Search by name…"
              value={q}
              onChange={(e) => setQ(e?.target ? e.target.value : e)}
            />
            <div style={{ maxHeight: 260, overflowY: 'auto', marginTop: 8 }}>
              {loading && <div style={muted}>Searching…</div>}
              {!loading && error && <div style={{ ...muted, color: 'var(--danger)' }}>{error}</div>}
              {!loading && !error && options.length === 0 && (
                <div style={muted}>No results found.</div>
              )}
              {!loading &&
                options.map((o) => {
                  const oid = getOptionValue(o)
                  const active = value && getOptionValue(value) === oid
                  return (
                    <button
                      key={oid}
                      type="button"
                      onClick={() => {
                        onChange(o)
                        setOpen(false)
                        setQ('')
                      }}
                      style={{
                        display: 'block',
                        width: '100%',
                        textAlign: 'left',
                        padding: '8px 10px',
                        cursor: 'pointer',
                        borderRadius: 'var(--radius-sm)',
                        background: active ? 'var(--brand-subtle)' : 'transparent',
                        border: 'none',
                        font: 'var(--type-body)',
                        color: 'var(--text-strong)',
                      }}
                    >
                      {getOptionLabel(o)}
                      {o.code && (
                        <span
                          style={{
                            marginLeft: 8,
                            fontFamily: 'var(--font-mono)',
                            color: 'var(--text-muted)',
                            fontSize: 12,
                          }}
                        >
                          {o.code}
                        </span>
                      )}
                    </button>
                  )
                })}
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}

const direction = (d) => (
  <Badge tone={d === 'CREDIT' ? 'success' : 'warning'}>{pretty(d)}</Badge>
)

function Details({ items }) {
  return (
    <div style={grid}>
      {items.map(([label, value]) => (
        <MetaRow key={label} label={label} value={value || '—'} />
      ))}
    </div>
  )
}

function MiniTable({ heads, rows, empty }) {
  if (!rows.length) return <div style={{ color: 'var(--text-muted)' }}>{empty}</div>
  const cell = {
    padding: '8px 10px',
    textAlign: 'left',
    borderBottom: '1px solid var(--border-default)',
  }
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', font: 'var(--type-body)' }}>
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h} style={cell}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, cells }) => (
            <tr key={key}>
              {cells.map((c, i) => (
                <td key={heads[i]} style={cell}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function CustomerHistory({ leaf, moduleLabel, parentLabel, onNavigate }) {
  const { showToast, factories } = useStore()

  const [selected, setSelected] = useState(null)
  const [typeFilter, setTypeFilter] = useState('')
  const [place, setPlace] = useState(null)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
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
      const params = { page: 0, size: 20 }
      if (q) params.q = q
      if (typeFilter) params.type = [typeFilter]
      if (place?.id) params.locationId = place.id
      const res = await customerApi.listCustomers(params)
      return res?.data?.items || []
    },
    [typeFilter, place]
  )

  const places = useMemo(
    () => [
      ...factories.map((f) => ({ id: f.id, name: f.name, label: `Factory · ${f.name}` })),
      ...showrooms.map((s) => ({ id: s.id, name: s.name, label: `Showroom · ${s.name}` })),
    ],
    [factories, showrooms]
  )
  const fetchPlaces = useCallback(
    async ({ q }) => places.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())),
    [places]
  )

  useEffect(() => {
    setData(null)
    if (!selected?.id) {
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    const req = { products: PRODUCT_LIMIT }
    if (from) req.from = from
    if (to) req.to = to
    reportApi
      .getCustomerHistoryReports(selected.id, req)
      .then((res) => !cancelled && setData(res?.data || null))
      .catch((e) => !cancelled && showToast('Could not load customer history', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [selected?.id, from, to, showToast])

  function openInvoice(row) {
    const id = row?.id || row?.ref?.id
    if (!id) return
    if (!onNavigate) {
      showToast('Navigation unavailable', 'This page was not given an onNavigate handler.', true)
      return
    }
    onNavigate({
      id: 'invoicedetails',
      view: 'invoicedetails',
      label: 'Invoice Details',
      params: { invoiceId: id },
    })
  }

  const c = data?.customer
  const p = data?.purchases || {}
  const a = data?.account || {}
  const invoices = data?.openInvoices || []

  const rows = (data?.products || []).map((r, i) => ({
    ...r,
    id: r.stockItem?.id || i,
    code: r.code || r.stockItem?.code,
  }))

  const right = (key, label, render) => ({ key, label, width: 130, align: 'right', render })
  const columns = [
    { key: 'code', label: 'Code', width: 130, mono: true },
    { key: 'name', label: 'Product', width: 240 },
    { key: 'itemType', label: 'Item type', width: 140, render: (r) => pretty(r.stockItem?.itemType) },
    right('orders', 'Orders', (r) => num(r.orders)),
    right('quantity', 'Quantity', (r) => num(r.quantity)),
    right('net', 'Net', (r) => cash(r.net)),
    right('vat', 'VAT', (r) => cash(r.vat)),
    right('total', 'Total', (r) => cash(r.total)),
    right('shareOfNetPct', 'Share of net', (r) => `${r.shareOfNetPct ?? 0}%`),
    { key: 'lastPurchased', label: 'Last bought', width: 130, render: (r) => date(r.lastPurchased) },
  ]

  return (
    <>
      {loading && <Loader overlay label="Loading customer history…" />}
      <ReportShell
        wide
        crumbs={[moduleLabel, parentLabel]}
        title={leaf?.label || 'Customer History'}
        icon={leaf?.icon}
        description="Purchases, account activity, products and open invoices for a selected customer."
        filters={[]}
        filterValues={{}}
        onFilterChange={() => {}}
        stats={[
          { label: 'Purchases total', value: moneyShort(p.total || 0), delta: `${num(p.orders)} orders` },
          { label: 'Outstanding', value: moneyShort(p.outstanding || 0), delta: `${num(p.openInvoiceCount)} open invoices` },
          { label: 'Wallet balance', value: moneyShort(c?.walletBalance || 0) },
          { label: 'Deposit balance', value: moneyShort(c?.depositBalance || 0) },
        ]}
        columns={columns}
        rows={rows}
        tableTitle="Products purchased"
        emptyTitle={selected ? 'No products to show' : 'Pick a customer to begin'}
        emptyDescription={selected ? 'Nothing was returned for this period.' : 'Search for a customer above.'}
        footnote={
          data?.generatedAt ? `Generated ${new Date(data.generatedAt).toLocaleString()}` : ''
        }
      >
        <Panel title="Filters" description="Leave From empty for lifetime history.">
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <SearchableSelect label="Customer" value={selected} onChange={setSelected}
              fetcher={fetchCustomers} placeholder="Search by name…" width={260} />
            <Select label="Customer type" options={TYPES} value={typeFilter}
              onChange={(e) => {
                const next = val(e)
                setTypeFilter(next)
                if (next && selected?.type !== next) setSelected(null)
              }}
              style={{ width: 200 }} />
            <SearchableSelect label="Location" value={place} onChange={setPlace}
              fetcher={fetchPlaces} getOptionLabel={(o) => o.label} placeholder="All locations" />
            <Input label="From" type="date" value={from} onChange={(e) => setFrom(val(e))} />
            <Input label="To" type="date" value={to} onChange={(e) => setTo(val(e))} />
            <Button variant="ghost" onClick={() => {
              setSelected(null)
              setTypeFilter('')
              setPlace(null)
              setFrom('')
              setTo('')
            }}>
              Clear
            </Button>
          </div>
        </Panel>

        {c && (
          <>
            <Panel title="Customer">
              <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                <Badge tone="brand">{c.typeLabel || pretty(c.type)}</Badge>
                <Badge tone={c.status === 'ACTIVE' ? 'success' : 'warning'}>{pretty(c.status)}</Badge>
                {(c.temporary ?? c.isTemporary) && <Badge tone="warning">Temporary</Badge>}
              </div>
              <Details items={[
                ['Code', c.code], ['Name', c.name], ['Phone', c.phone], ['Email', c.email],
                ['TIN', c.tin], ['Address', c.address], ['City', c.city], ['State', c.stateCode],
                ['Dealer category', c.dealerCategoryName],
                ['Correspondent', c.correspondent && `${c.correspondent.name} (${c.correspondent.code})`],
                ['Location', c.location && `${c.location.name} (${c.location.code})`],
                ['Location type', pretty(c.location?.type)],
                ['Credit limit', cash(c.creditLimit)],
              ]} />
            </Panel>

            <Panel title="Purchases"
              description={`${date(data.period?.from)} to ${date(data.period?.to)} · ${pretty(data.period?.basis)}`}>
              <Details items={[
                ['Orders', num(p.orders)], ['Lines', num(p.lines)], ['Quantity', num(p.quantity)],
                ['Gross', cash(p.gross)], ['Discounts', cash(p.discounts)], ['Net', cash(p.net)],
                ['VAT', cash(p.vat)], ['Total', cash(p.total)],
                ['Average order', cash(p.averageOrderValue)],
                ['First purchase', date(p.firstPurchase)], ['Last purchase', date(p.lastPurchase)],
                ['Outstanding', cash(p.outstanding)], ['Open invoices', num(p.openInvoiceCount)],
              ]} />
            </Panel>

            <Panel title="Account activity" description="Amounts, with entry counts in brackets.">
              <MiniTable
                heads={['Account', 'Current balance', 'Credits', 'Debits', 'Net']}
                empty=""
                rows={[
                  ['Wallet', a.wallet],
                  ['Deposit', a.deposit],
                  ['All accounts', a],
                ].map(([name, x]) => ({
                  key: name,
                  cells: [
                    name,
                    x?.currentBalance == null ? '—' : cash(x.currentBalance),
                    movement(x?.credits),
                    movement(x?.debits),
                    cash(x?.net),
                  ],
                }))}
              />
              <h4>By type</h4>
              <MiniTable
                heads={['Type', 'Direction', 'Count', 'Amount']}
                empty="No account activity by type."
                rows={(a.byType || []).map((t) => ({
                  key: t.type,
                  cells: [t.label || pretty(t.type), direction(t.direction), num(t.count), cash(t.amount)],
                }))}
              />
              <h4>Recent transactions</h4>
              <MiniTable
                heads={['Date', 'Reference', 'Type', 'Description', 'Account', 'Direction', 'Amount', 'Balance after', 'Source']}
                empty="No recent transactions."
                rows={(a.recentTransactions || []).map((t) => ({
                  key: t.id,
                  cells: [
                    date(t.date),
                    t.reference || '—',
                    t.displayType || pretty(t.entryType),
                    t.description || '—',
                    pretty(t.balanceType),
                    direction(t.direction),
                    <span style={{ whiteSpace: 'nowrap', color: t.amount < 0 ? 'var(--danger)' : 'var(--text-strong)' }}>
                      {t.amount < 0 ? '− ' : ''}{cash(Math.abs(t.amount))}
                    </span>,
                    cash(t.balanceAfter),
                    pretty(t.sourceModule),
                  ],
                }))}
              />
              {a.truncated && <p>Only some transactions are shown. Narrow the dates to see others.</p>}
            </Panel>

            <Panel title="Open invoices">
              <MiniTable
                heads={['Invoice', 'Status', 'Issued', 'Due', 'Total', 'Balance']}
                empty="No open invoices."
                rows={invoices.map((v) => ({
                  key: v.id,
                  cells: [
                    <Button variant="ghost" onClick={() => openInvoice(v)}>{v.number}</Button>,
                    pretty(v.ref?.status),
                    date(v.issueDate),
                    date(v.dueDate),
                    cash(v.total),
                    cash(v.balance),
                  ],
                }))}
              />
            </Panel>
          </>
        )}
      </ReportShell>
    </>
  )
}