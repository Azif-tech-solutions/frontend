// PendingSupplyReports.jsx — Others › Pending Supply Reports (PRD 5.7.19)
// Completed sales whose goods have not all left yet, from
// GET /cashier/reports/pending-supply. Click a row to see what is still owed
// line by line and every waybill raised so far (GET /cashier/supply/lookup).
import { useCallback, useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import { ReportTable } from '../../ds/components/data/ReportTable.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { Panel, MetaRow } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDate } from '../utils.js'
import CashierApi from '../../api/CashierApi.ts'
import ShowroomApi from '../../api/ShowroomApi.ts'

const cashierApi = new CashierApi()
const showroomApi = new ShowroomApi()

const PAGE_SIZE = 50

const STATUSES = [
  { value: '', label: 'Still owed' },
  { value: 'NOT_SUPPLIED', label: 'Not supplied' },
  { value: 'PARTIALLY_SUPPLIED', label: 'Part supplied' },
  { value: 'FULLY_SUPPLIED', label: 'Fully supplied' },
]
const STATUS_LABEL = { NOT_SUPPLIED: 'Not supplied', PARTIALLY_SUPPLIED: 'Part supplied', FULLY_SUPPLIED: 'Fully supplied' }
const STATUS_TONE = { NOT_SUPPLIED: 'danger', PARTIALLY_SUPPLIED: 'warning', FULLY_SUPPLIED: 'success' }
const pretty = (s) => STATUS_LABEL[s] || String(s || '—').toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())

// Defined outside the component so SearchableSelect doesn't refetch every render.
const searchShowrooms = async ({ q }) => {
  const res = await showroomApi.lookupPickerWithAreas({ q: q || undefined })
  return res?.data || []
}

function Progress({ pct }) {
  const v = Math.max(0, Math.min(100, Number(pct) || 0))
  const tone = v >= 100 ? 'var(--success)' : v > 0 ? 'var(--warning)' : 'var(--danger)'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'var(--surface-sunken)', overflow: 'hidden' }}>
        <div style={{ width: `${v}%`, height: '100%', background: tone }} />
      </div>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, minWidth: 34, textAlign: 'right' }}>{v}%</span>
    </div>
  )
}

/** What is still owed on one sale, line by line, and the waybills raised so far. */
function SupplyDetail({ saleRef, onClose }) {
  const { showToast } = useStore()
  const [data, setData] = useState(null)

  useEffect(() => {
    if (!saleRef) return
    let cancelled = false
    cashierApi
      .lookupSupply(saleRef)
      .then((res) => { if (!cancelled) setData(res?.data || null) })
      .catch((e) => {
        if (cancelled) return
        showToast('Could not load supply position', e.message, true)
        onClose()
      })
    return () => { cancelled = true }
  }, [saleRef, showToast, onClose])

  const lines = data?.lines || []
  const history = data?.history || []

  return (
    <Dialog open={!!saleRef} width={760} title={`Supply position — ${saleRef || ''}`} onClose={onClose}>
      {!data ? (
        <Loader label="Loading…" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <MetaRow label="Customer" value={`${data.customerName || data.customer?.name || '—'}${data.customer?.code ? ` · ${data.customer.code}` : ''}`} />
            <MetaRow label="Invoice" value={data.invoiceNumber || 'Not issued'} mono />
            <MetaRow label="Progress" value={<Progress pct={data.totals?.progressPct} />} />
            <MetaRow label="Waybills raised" value={String(data.waybillCount ?? history.length)} />
          </div>
          <Panel title="Lines" padding={0}>
            <ReportTable
              columns={[
                { key: 'product', label: 'Product', width: 240, render: (l) => `${l.product || l.stockItem?.name || '—'}${l.stockItem?.code ? ` · ${l.stockItem.code}` : ''}` },
                { key: 'unit', label: 'Unit', width: 100, render: (l) => l.unit || '—' },
                { key: 'purchased', label: 'Bought', width: 100, align: 'right', mono: true, render: (l) => fmt(l.purchased) },
                { key: 'supplied', label: 'Supplied', width: 100, align: 'right', mono: true, render: (l) => fmt(l.supplied) },
                { key: 'outstanding', label: 'Still owed', width: 110, align: 'right', mono: true, render: (l) => fmt(l.outstanding) },
              ]}
              rows={lines}
              rowKey={(l, i) => l.saleLineId || i}
              stickyHeader={false}
              style={{ border: 'none', borderRadius: 0 }}
            />
          </Panel>
          <Panel title="Deliveries so far" padding={history.length ? 0 : 16}>
            {history.length === 0 ? (
              <div style={{ color: 'var(--text-muted)' }}>No goods have left for this sale yet.</div>
            ) : (
              <ReportTable
                columns={[
                  { key: 'waybillRef', label: 'Waybill', width: 120, mono: true, render: (h) => h.waybillRef || h.waybill?.code || '—' },
                  { key: 'date', label: 'Date', width: 120, render: (h) => (h.date ? fmtDate(h.date) : '—') },
                  { key: 'product', label: 'Product', width: 200, render: (h) => h.product || '—' },
                  { key: 'quantity', label: 'Qty', width: 80, align: 'right', mono: true, render: (h) => fmt(h.quantity) },
                  { key: 'by', label: 'Driver / collector', width: 170, render: (h) => h.driver?.name || h.collectedBy || '—' },
                  { key: 'status', label: 'Status', width: 120, render: (h) => pretty(h.status) },
                ]}
                rows={history}
                rowKey={(h, i) => `${h.waybillRef || i}-${i}`}
                stickyHeader={false}
                style={{ border: 'none', borderRadius: 0 }}
              />
            )}
          </Panel>
        </div>
      )}
    </Dialog>
  )
}

export default function PendingSupplyReports({ leaf, moduleLabel, parentLabel }) {
  const { showToast } = useStore()

  const [status, setStatus] = useState('')
  const [showroom, setShowroom] = useState(null)
  const [search, setSearch] = useState('')
  const [invoice, setInvoice] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(0)

  const [result, setResult] = useState(null) // { items, totalItems, totalPages, summary }
  const [loading, setLoading] = useState(true)
  const [openRef, setOpenRef] = useState(null)
  const closeDetail = useCallback(() => setOpenRef(null), [])

  // Debounce the invoice / transaction search.
  useEffect(() => {
    const t = setTimeout(() => setInvoice(search.trim()), 350)
    return () => clearTimeout(t)
  }, [search])

  const dateError = from && to && to < from ? 'Must be on or after From' : undefined

  useEffect(() => {
    if (dateError) return
    let cancelled = false
    cashierApi
      .getPendingSupply({
        status: status || undefined,
        locationId: showroom?.id || undefined,
        invoice: invoice || undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        size: PAGE_SIZE,
      })
      .then((res) => { if (!cancelled) setResult(res?.data || null) })
      .catch((e) => !cancelled && showToast('Could not load pending supply', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [status, showroom?.id, invoice, from, to, page, dateError, showToast])

  // Any filter change goes back to the first page.
  const resetPage = (fn) => (v) => { setPage(0); fn(v) }

  const items = result?.items || []
  const s = result?.summary || {}

  const columns = [
    { key: 'saleRef', label: 'Sale', width: 110, mono: true },
    { key: 'invoiceNumber', label: 'Invoice', width: 110, mono: true, render: (r) => r.invoiceNumber || <span style={{ color: 'var(--text-muted)' }}>Draft</span> },
    { key: 'customerName', label: 'Customer', width: 200, render: (r) => r.customerName || r.customer?.name || '—' },
    { key: 'date', label: 'Sold on', width: 120, render: (r) => (r.date ? fmtDate(r.date) : '—') },
    { key: 'lines', label: 'Lines', width: 80, align: 'right', mono: true, render: (r) => fmt(r.lines) },
    { key: 'ordered', label: 'Bought', width: 100, align: 'right', mono: true, render: (r) => fmt(r.ordered) },
    { key: 'supplied', label: 'Supplied', width: 100, align: 'right', mono: true, render: (r) => fmt(r.supplied) },
    { key: 'outstanding', label: 'Still owed', width: 110, align: 'right', mono: true, render: (r) => fmt(r.outstanding) },
    { key: 'progressPct', label: 'Progress', width: 160, render: (r) => <Progress pct={r.progressPct} /> },
    { key: 'deliveries', label: 'Waybills', width: 100, align: 'right', mono: true, render: (r) => fmt(r.deliveries) },
    { key: 'lastSupply', label: 'Last supply', width: 130, render: (r) => (r.lastSupply ? fmtDate(r.lastSupply) : '—') },
    { key: 'status', label: 'Status', width: 140, render: (r) => <Badge tone={STATUS_TONE[r.status] || 'neutral'}>{pretty(r.status)}</Badge> },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel]}
      title={leaf?.label || 'Pending Supply Reports'}
      icon={leaf?.icon}
      description="Completed sales whose goods have not all been supplied yet, oldest first. Click a sale to see what is still owed on each line and every waybill raised against it."
      stats={[
        { label: 'Sales still owed goods', value: fmt(s.invoicesPending ?? 0) },
        { label: 'Units bought', value: fmt(s.unitsOrdered ?? 0) },
        { label: 'Units still owed', value: fmt(s.unitsOutstanding ?? 0), tone: s.unitsOutstanding ? 'negative' : undefined },
        { label: 'Supplied so far', value: `${s.fulfilledPct ?? 0}%`, hint: `${fmt(s.unitsSupplied ?? 0)} units` },
      ]}
      columns={columns}
      rows={items.map((r) => ({ ...r, id: r.sale?.id || r.saleRef }))}
      tableTitle="Sales by supply status"
      onRowClick={(r) => setOpenRef(r.saleRef)}
      pagination={{
        page,
        pageCount: result?.totalPages || 0,
        pageSize: PAGE_SIZE,
        total: result?.totalItems || 0,
        onPage: setPage,
      }}
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
          <Input label="Invoice or sale" placeholder="INV-12 or TXN-30" value={search} onChange={(e) => { setPage(0); setSearch(e.target.value) }} />
          <SearchableSelect
            label="Showroom"
            value={showroom}
            onChange={resetPage(setShowroom)}
            fetcher={searchShowrooms}
            getOptionLabel={(l) => l.label || l.name || l.code}
            getOptionValue={(l) => l.id}
            placeholder="All showrooms"
            width={200}
          />
          <Input label="Sold from" type="date" value={from} onChange={(e) => { setPage(0); setFrom(e.target.value) }} />
          <Input label="Sold to" type="date" value={to} onChange={(e) => { setPage(0); setTo(e.target.value) }} error={dateError} />
          <Segmented options={STATUSES} value={status} onChange={resetPage(setStatus)} size="sm" />
        </div>
      }
      emptyTitle="Nothing owed"
      emptyDescription="Every completed sale matching these filters has been fully supplied."
      footnote="A sale stays on this report until every line has left through a waybill (delivery or collection). Raise waybills from Cashier › Generate Waybill."
    >
      {loading && <Loader label="Loading pending supply…" />}
      <SupplyDetail saleRef={openRef} onClose={closeDetail} />
    </ReportShell>
  )
}
