// import { useState } from 'react'
// import { Badge } from '../../ds/components/core/Badge.jsx'
// import { ReportShell } from '../shells/ReportShell.jsx'
// import { Panel, MetaRow } from '../shells/Page.jsx'
// import { drivers } from '../sample.js'
// import { waybillHistory } from '../sampleHistory.js'
// import { fmt } from '../utils.js'

// const invoices = [...new Set(waybillHistory.map((w) => w.invoice))]

// export default function WaybillHistory({ leaf, moduleLabel, parentLabel }) {
//   const [invoice, setInvoice] = useState('INV-31240')

//   const rows = waybillHistory
//     .filter((w) => w.invoice === invoice)
//     .map((w) => ({ ...w, outstanding: w.ordered - w.qty }))

//   const header = rows[0]
//   const ordered = rows.reduce((n, r) => n + r.ordered, 0)
//   const supplied = rows.reduce((n, r) => n + r.qty, 0)
//   const outstanding = ordered - supplied
//   const waybills = new Set(rows.filter((r) => r.waybill !== '—').map((r) => r.waybill))

//   const columns = [
//     {
//       key: 'waybill', label: 'Waybill no.', width: 130, mono: true,
//       render: (r) => (r.waybill === '—' ? <span style={{ color: 'var(--text-subtle)' }}>Not raised</span> : r.waybill),
//     },
//     { key: 'supplied', label: 'Supply date', width: 140 },
//     { key: 'product', label: 'Product', width: 260 },
//     { key: 'ordered', label: 'Qty on invoice', width: 150, align: 'right', mono: true, render: (r) => fmt(r.ordered) },
//     {
//       key: 'qty', label: 'Qty supplied', width: 145, align: 'right', mono: true,
//       render: (r) => (r.qty ? <span style={{ color: 'var(--success)' }}>{fmt(r.qty)}</span> : '—'),
//     },
//     {
//       key: 'outstanding', label: 'Outstanding', width: 145, align: 'right', mono: true,
//       render: (r) => (r.outstanding ? <span style={{ color: 'var(--danger)' }}>{fmt(r.outstanding)}</span> : fmt(0)),
//     },
//     { key: 'driver', label: 'Driver', width: 170 },
//     { key: 'receivedBy', label: 'Received by', width: 160 },
//     {
//       key: 'status', label: 'Status', width: 140,
//       render: (r) => <Badge tone={r.status === 'Delivered' ? 'success' : 'warning'}>{r.status}</Badge>,
//     },
//   ]

//   return (
//     <ReportShell
//       wide
//       crumbs={[moduleLabel, parentLabel]}
//       title={leaf?.label || 'Waybill History'}
//       icon={leaf?.icon}
//       description="Trace how the products on a sales invoice were supplied over time. Particularly useful where an invoice is fulfilled across several deliveries rather than a single shipment."
//       filters={[
//         { key: 'invoice', label: 'Invoice number', type: 'select', options: invoices.map((i) => ({ value: i, label: i })) },
//         { key: 'driver', label: 'Driver', type: 'select', options: drivers },
//         { key: 'status', label: 'Status', type: 'select', options: [{ value: 'delivered', label: 'Delivered' }, { value: 'outstanding', label: 'Outstanding' }] },
//         { key: 'from', label: 'Date from', type: 'date' },
//         { key: 'to', label: 'Date to', type: 'date' },
//       ]}
//       filterValues={{ invoice }}
//       onFilterChange={(k, v) => { if (k === 'invoice') setInvoice(v) }}
//       stats={[
//         { label: 'Quantity invoiced', value: fmt(ordered) },
//         { label: 'Quantity supplied', value: fmt(supplied), delta: `${Math.round((supplied / ordered) * 100)}% fulfilled` },
//         { label: 'Still outstanding', value: fmt(outstanding), tone: outstanding ? 'negative' : undefined },
//         { label: 'Waybills raised', value: String(waybills.size), hint: waybills.size > 1 ? 'Multi-delivery' : 'Single delivery' },
//       ]}
//       columns={columns}
//       rows={rows}
//       totals={{ waybill: 'Total', ordered: fmt(ordered), qty: fmt(supplied), outstanding: fmt(outstanding) }}
//       tableTitle={`Supply history for ${invoice}`}
//       emptyTitle="No supply records for this invoice"
//       emptyDescription="Nothing has been released against this invoice yet."
//       footnote="Every completed release carries a waybill with a unique reference. Lines showing no waybill have not been supplied and remain outstanding against the invoice."
//     >
//       <Panel title="Invoice" description="The sales transaction whose supply history is shown below.">
//         <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0 32px' }}>
//           <div>
//             <MetaRow label="Invoice number" value={header.invoice} mono />
//             <MetaRow label="Customer" value={header.customer} />
//             <MetaRow label="Invoice date" value={header.invoiceDate} />
//           </div>
//           <div>
//             <MetaRow label="Product lines" value={rows.length} mono />
//             <MetaRow label="Deliveries made" value={waybills.size} mono />
//             <MetaRow label="Fulfilment" value={`${Math.round((supplied / ordered) * 100)}%`} mono tone={outstanding ? undefined : 'positive'} />
//           </div>
//         </div>
//         <div style={{ marginTop: 14 }}>
//           <div style={{ height: 8, borderRadius: 'var(--radius-full)', background: 'var(--surface-sunken)', overflow: 'hidden' }}>
//             <div style={{ width: `${(supplied / ordered) * 100}%`, height: '100%', background: outstanding ? 'var(--brand)' : 'var(--success)' }} />
//           </div>
//           <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
//             <Badge tone={outstanding ? 'warning' : 'success'}>
//               {outstanding ? `${fmt(outstanding)} outstanding` : 'Fully supplied'}
//             </Badge>
//             {waybills.size > 1 && <Badge tone="neutral">Fulfilled across {waybills.size} deliveries</Badge>}
//           </div>
//         </div>
//       </Panel>
//     </ReportShell>
//   )
// }

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import { RegisterShell } from '../shells/RegisterShell.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { Panel, MetaRow } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDate } from '../utils.js'
import HistoryApi from '../../api/HistoryApi.js'
import InventoryApi from '../../api/InventoryApi.js'
import CustomerApi from '../../api/CustomerApi.js'
import ShowroomApi from '../../api/ShowroomApi.js'

const historyApi = new HistoryApi()
const inventoryApi = new InventoryApi()
const customerApi = new CustomerApi()
const showroomApi = new ShowroomApi()

const PAGE_SIZE = 20

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'PARTIAL', label: 'Partial' },
  { value: 'OUTSTANDING', label: 'Outstanding' },
]

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
function val(payload) {
  if (payload == null) return payload
  if (typeof payload === 'object') {
    if (payload.target && 'value' in payload.target) return payload.target.value
    if ('value' in payload) return payload.value
  }
  return payload
}

const pretty = (s) =>
  String(s || '')
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')

/* ------------------------------------------------------------------ */
/*  Searchable select — async options via a fetcher                    */
/* ------------------------------------------------------------------ */
function SearchableSelect({
  label,
  value,
  onChange,
  fetcher,
  getOptionLabel = (o) => o.name,
  getOptionValue = (o) => o.id,
  placeholder = 'Search…',
  clearable = true,
  width = 220,
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [options, setOptions] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const containerRef = useRef(null)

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

  // close on outside click
  useEffect(() => {
    if (!open) return
    function handleClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  const labelStyle = { font: 'var(--type-caption)', color: 'var(--text-muted)', marginBottom: 6 }

  return (
    <div ref={containerRef} style={{ position: 'relative', width }}>
      <div style={labelStyle}>{label}</div>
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
        {value && clearable && (
          <button
            type="button"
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
            aria-label="Clear"
          >
            ×
          </button>
        )}
      </div>
      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            zIndex: 30,
            background: 'var(--surface-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-control)',
            boxShadow: 'var(--shadow-md)',
            padding: 10,
          }}
        >
          <Input
            autoFocus
            placeholder="Search…"
            value={q}
            onChange={(e) => setQ(val(e))}
          />
          <div style={{ maxHeight: 260, overflowY: 'auto', marginTop: 8 }}>
            {loading && (
              <div style={{ padding: 8, color: 'var(--text-muted)' }}>Searching…</div>
            )}
            {!loading && error && (
              <div style={{ padding: 8, color: 'var(--danger)' }}>{error}</div>
            )}
            {!loading && !error && options.length === 0 && (
              <div style={{ padding: 8, color: 'var(--text-muted)' }}>No results.</div>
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
                  </button>
                )
              })}
          </div>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Main page                                                          */
/* ------------------------------------------------------------------ */
export default function WaybillHistory({ leaf, moduleLabel, parentLabel }) {
  const { showToast, factories } = useStore()
  const crumbs = [moduleLabel, parentLabel, leaf?.label].filter(Boolean)

  // drill-down
  const [selectedInvoice, setSelectedInvoice] = useState(null)

  // filters
  const [invoiceInput, setInvoiceInput] = useState('')
  const [debouncedInvoice, setDebouncedInvoice] = useState('')
  const [customer, setCustomer] = useState(null)
  const [driver, setDriver] = useState(null)
  const [location, setLocation] = useState(null)
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(0)

  // data
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  // showrooms
  const [showrooms, setShowrooms] = useState([])
  useEffect(() => {
    let cancelled = false
    showroomApi
      .listShowrooms({ status: ['ACTIVE'] })
      .then((r) => !cancelled && setShowrooms(r?.data?.items || []))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  // debounce the invoice search field
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedInvoice(invoiceInput.trim())
      setPage(0)
    }, 300)
    return () => clearTimeout(t)
  }, [invoiceInput])

  /* ---------------------------------------------------------------- */
  /*  Fetchers for the searchable dropdowns                            */
  /* ---------------------------------------------------------------- */
  const fetchCustomers = useCallback(async ({ q }) => {
    const res = await customerApi.listCustomers({ page: 0, size: 20, q: q || undefined })
    return res?.data?.items || []
  }, [])

  const fetchDrivers = useCallback(async ({ q }) => {
    const res = await inventoryApi.listDrivers({ page: 0, size: 20, q: q || undefined })
    return res?.data?.items || []
  }, [])

  const allLocations = useMemo(
    () => [
      ...factories.map((f) => ({ id: f.id, name: f.name, kind: 'FACTORY' })),
      ...showrooms.map((s) => ({ id: s.id, name: s.name, kind: 'SHOWROOM' })),
    ],
    [factories, showrooms]
  )

  const fetchLocations = useCallback(
    async ({ q }) => {
      if (!q) return allLocations
      const lower = q.toLowerCase()
      return allLocations.filter((o) => o.name.toLowerCase().includes(lower))
    },
    [allLocations]
  )

  /* ---------------------------------------------------------------- */
  /*  Load                                                             */
  /* ---------------------------------------------------------------- */
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const q = { page, size: PAGE_SIZE }
      if (debouncedInvoice) q.invoice = debouncedInvoice
      if (customer) q.customerId = customer.id
      if (driver) q.driverId = driver.id
      if (location) q.locationId = location.id
      if (status) q.status = status
      if (from) q.from = from
      if (to) q.to = to

      const res = await historyApi.getWaybillHistory(q)
      setData(res.data)
    } catch (e) {
      showToast('Could not load waybill history', e.message, true)
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedInvoice, customer, driver, location, status, from, to, page, showToast, refreshKey])

  useEffect(() => {
    load()
  }, [load])

  /* ---------------------------------------------------------------- */
  /*  Normalize the response                                           */
  /* ---------------------------------------------------------------- */
  const invoiceList = useMemo(() => {
    if (!data) return []
    if (Array.isArray(data.invoices) && data.invoices.length > 0) return data.invoices
    if (data.invoice?.invoice) return [data.invoice]
    return []
  }, [data])

  const totalItems = data?.totalItems || 0
  const totalPages = data?.totalPages || 0

  const resetPage = () => setPage(0)

  function clearFilters() {
    setInvoiceInput('')
    setCustomer(null)
    setDriver(null)
    setLocation(null)
    setStatus('')
    setFrom('')
    setTo('')
    setPage(0)
  }

  /* ---------------------------------------------------------------- */
  /*  Detail view                                                      */
  /* ---------------------------------------------------------------- */
  if (selectedInvoice) {
    const h = selectedInvoice.invoice
    const stats = selectedInvoice.stats || {}
    const rows = selectedInvoice.rows || []
    const fulfilledPct = Number(stats.fulfilledPct || 0)
    const stillOutstanding = Number(stats.stillOutstanding || 0)

    const rowColumns = [
      {
        key: 'waybill',
        label: 'Waybill no.',
        width: 130,
        mono: true,
        render: (r) =>
          r.waybill ? r.waybill : <span style={{ color: 'var(--text-subtle)' }}>Not raised</span>,
      },
      {
        key: 'supplyDate',
        label: 'Supply date',
        width: 140,
        render: (r) => (r.supplyDate ? fmtDate(r.supplyDate) : '—'),
      },
      { key: 'product', label: 'Product', width: 260, render: (r) => r.product?.name || '—' },
      {
        key: 'ordered',
        label: 'Qty on invoice',
        width: 150,
        align: 'right',
        mono: true,
        render: (r) => fmt(r.ordered || 0),
      },
      {
        key: 'qtySupplied',
        label: 'Qty supplied',
        width: 145,
        align: 'right',
        mono: true,
        render: (r) =>
          r.qtySupplied ? (
            <span style={{ color: 'var(--success)' }}>{fmt(r.qtySupplied)}</span>
          ) : (
            '—'
          ),
      },
      {
        key: 'outstanding',
        label: 'Outstanding',
        width: 145,
        align: 'right',
        mono: true,
        render: (r) =>
          r.outstanding ? (
            <span style={{ color: 'var(--danger)' }}>{fmt(r.outstanding)}</span>
          ) : (
            fmt(0)
          ),
      },
      { key: 'driver', label: 'Driver', width: 170, render: (r) => r.driver?.name || '—' },
      { key: 'receivedBy', label: 'Received by', width: 160, render: (r) => r.receivedBy || '—' },
      {
        key: 'status',
        label: 'Status',
        width: 140,
        render: (r) => {
          const s = String(r.status || '').toUpperCase()
          const tone =
            s === 'DELIVERED' ? 'success' : s === 'OUTSTANDING' ? 'warning' : 'info'
          return <Badge tone={tone}>{pretty(r.status)}</Badge>
        },
      },
    ]

    return (
      <>
        {loading && <Loader overlay label="Loading invoice…" />}
        <ReportShell
          wide
          crumbs={crumbs}
          title={`Supply history — ${h?.number || ''}`}
          icon="truck"
          description="Trace how the products on this invoice were supplied across one or more waybills."
          headerActions={
            <Button variant="ghost" iconLeft="arrow-left" onClick={() => setSelectedInvoice(null)}>
              Back to list
            </Button>
          }
          filters={[]}
          stats={[
            { label: 'Quantity invoiced', value: fmt(stats.quantityInvoiced || 0) },
            {
              label: 'Quantity supplied',
              value: fmt(stats.quantitySupplied || 0),
              delta: `${fulfilledPct.toFixed(0)}% fulfilled`,
            },
            {
              label: 'Still outstanding',
              value: fmt(stillOutstanding),
              tone: stillOutstanding ? 'negative' : undefined,
            },
            {
              label: 'Waybills raised',
              value: String(stats.waybillsRaised || 0),
              hint: stats.deliveryPattern || '',
            },
          ]}
          columns={rowColumns}
          rows={rows}
          tableTitle={`Supply history for ${h?.number || ''}`}
          emptyTitle="No supply records for this invoice"
          emptyDescription="Nothing has been released against this invoice yet."
          footnote="Every completed release carries a waybill with a unique reference. Lines showing no waybill remain outstanding against the invoice."
        >
          <Panel title="Invoice" description="The sales transaction whose supply history is shown above.">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                gap: '0 32px',
              }}
            >
              <div>
                <MetaRow label="Invoice number" value={h?.number || '—'} mono />
                <MetaRow label="Customer" value={h?.customer?.name || '—'} />
                <MetaRow
                  label="Invoice date"
                  value={h?.date ? fmtDate(h.date) : '—'}
                />
              </div>
              <div>
                <MetaRow label="Sale reference" value={h?.saleRef || '—'} mono />
                <MetaRow label="Product lines" value={String(rows.length)} mono />
                <MetaRow
                  label="Deliveries made"
                  value={String(stats.waybillsRaised || 0)}
                  mono
                />
              </div>
            </div>
            <div style={{ marginTop: 14 }}>
              <div
                style={{
                  height: 8,
                  borderRadius: 'var(--radius-full)',
                  background: 'var(--surface-sunken)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.min(100, fulfilledPct)}%`,
                    height: '100%',
                    background: stillOutstanding ? 'var(--brand)' : 'var(--success)',
                  }}
                />
              </div>
              <div
                style={{
                  marginTop: 8,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <Badge tone={stillOutstanding ? 'warning' : 'success'}>
                  {stillOutstanding ? `${fmt(stillOutstanding)} outstanding` : 'Fully supplied'}
                </Badge>
                {(stats.waybillsRaised || 0) > 1 && (
                  <Badge tone="neutral">
                    Fulfilled across {stats.waybillsRaised} deliveries
                  </Badge>
                )}
              </div>
            </div>
          </Panel>
        </ReportShell>
      </>
    )
  }

  /* ---------------------------------------------------------------- */
  /*  List view                                                        */
  /* ---------------------------------------------------------------- */
  const invoiceColumns = [
    {
      key: 'number',
      label: 'Invoice',
      width: 130,
      mono: true,
      render: (r) => r.invoice?.number || '—',
    },
    {
      key: 'date',
      label: 'Date',
      width: 130,
      render: (r) => (r.invoice?.date ? fmtDate(r.invoice.date) : '—'),
    },
    {
      key: 'customer',
      label: 'Customer',
      width: 220,
      render: (r) => r.invoice?.customer?.name || '—',
    },
    {
      key: 'saleRef',
      label: 'Sale ref',
      width: 130,
      mono: true,
      render: (r) => r.invoice?.saleRef || '—',
    },
    {
      key: 'qtyInvoiced',
      label: 'Qty invoiced',
      width: 130,
      align: 'right',
      mono: true,
      render: (r) => fmt(r.stats?.quantityInvoiced || 0),
    },
    {
      key: 'qtySupplied',
      label: 'Qty supplied',
      width: 130,
      align: 'right',
      mono: true,
      render: (r) => fmt(r.stats?.quantitySupplied || 0),
    },
    {
      key: 'fulfilled',
      label: 'Fulfilled',
      width: 120,
      align: 'right',
      mono: true,
      render: (r) => `${Number(r.stats?.fulfilledPct || 0).toFixed(0)}%`,
    },
    {
      key: 'outstanding',
      label: 'Outstanding',
      width: 130,
      align: 'right',
      mono: true,
      render: (r) => {
        const n = Number(r.stats?.stillOutstanding || 0)
        return n ? <span style={{ color: 'var(--danger)' }}>{fmt(n)}</span> : fmt(0)
      },
    },
    {
      key: 'waybills',
      label: 'Waybills',
      width: 110,
      align: 'right',
      mono: true,
      render: (r) => String(r.stats?.waybillsRaised || 0),
    },
    {
      key: 'status',
      label: 'Status',
      width: 130,
      render: (r) => {
        const o = Number(r.stats?.stillOutstanding || 0)
        return (
          <Badge tone={o > 0 ? 'warning' : 'success'}>
            {o > 0 ? 'Outstanding' : 'Delivered'}
          </Badge>
        )
      },
    },
  ]

  const pageInvoiced = invoiceList.reduce((n, r) => n + (r.stats?.quantityInvoiced || 0), 0)
  const pageSupplied = invoiceList.reduce((n, r) => n + (r.stats?.quantitySupplied || 0), 0)
  const pageOutstanding = invoiceList.reduce(
    (n, r) => n + (r.stats?.stillOutstanding || 0),
    0
  )

  return (
    <>
      {loading && <Loader overlay label="Loading waybill history…" />}
      <RegisterShell
        wide
        crumbs={[moduleLabel, parentLabel]}
        title={leaf?.label || 'Waybill History'}
        icon={leaf?.icon}
        description="Trace how the products on a sales invoice were supplied over time. Particularly useful where an invoice is fulfilled across several deliveries rather than a single shipment."
        search={invoiceInput}
        onSearch={setInvoiceInput}
        searchPlaceholder="Search invoice number…"
        filters={
          <>
            <SearchableSelect
              label="Customer"
              value={customer}
              onChange={(v) => {
                setCustomer(v)
                resetPage()
              }}
              fetcher={fetchCustomers}
              getOptionLabel={(o) => o.name}
              getOptionValue={(o) => o.id}
              placeholder="All customers"
            />
            <SearchableSelect
              label="Driver"
              value={driver}
              onChange={(v) => {
                setDriver(v)
                resetPage()
              }}
              fetcher={fetchDrivers}
              getOptionLabel={(o) => o.name}
              getOptionValue={(o) => o.id}
              placeholder="All drivers"
            />
            <SearchableSelect
              label="Location"
              value={location}
              onChange={(v) => {
                setLocation(v)
                resetPage()
              }}
              fetcher={fetchLocations}
              getOptionLabel={(o) =>
                o.kind === 'FACTORY' ? `Factory · ${o.name}` : `Showroom · ${o.name}`
              }
              getOptionValue={(o) => o.id}
              placeholder="All locations"
            />
            <Select
              label="Status"
              options={STATUS_OPTIONS}
              value={status}
              onChange={(v) => {
                setStatus(val(v))
                resetPage()
              }}
              style={{ width: 160 }}
            />
            <Input
              label="From"
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(val(e))
                resetPage()
              }}
              style={{ width: 160 }}
            />
            <Input
              label="To"
              type="date"
              value={to}
              onChange={(e) => {
                setTo(val(e))
                resetPage()
              }}
              style={{ width: 160 }}
            />
            <Button variant="ghost" onClick={clearFilters}>
              Clear
            </Button>
          </>
        }
        stats={[
          { label: 'Invoices', value: String(totalItems) },
          { label: 'Qty invoiced (page)', value: fmt(pageInvoiced) },
          { label: 'Qty supplied (page)', value: fmt(pageSupplied) },
          {
            label: 'Outstanding (page)',
            value: fmt(pageOutstanding),
            tone: pageOutstanding ? 'warning' : undefined,
          },
        ]}
        columns={invoiceColumns}
        rows={invoiceList}
        pagination={{
          page,
          pageCount: totalPages,
          pageSize: PAGE_SIZE,
          total: totalItems,
          onPage: setPage,
        }}
        onRowClick={(r) => setSelectedInvoice(r)}
        emptyTitle="No waybills found"
        emptyDescription="Adjust your filters or clear the search to see all invoices."
        footnote="Click an invoice to see its full supply history across all waybills. Use the invoice search box for an exact match, or filter by customer, driver, location, status and date range."
      />
    </>
  )
}