// InvoiceHistory.jsx — Invoicing › Invoice History
// Every invoice on file (GET /invoicing/invoices), voided invoices
// (GET /invoicing/invoices/voided) and credit notes (GET /invoicing/credit-notes).
// Click an invoice to open it in Invoice Details, where it can be issued, paid,
// emailed, credited, voided or downloaded.
import { useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDate, fmtDateTime, money, moneyShort } from '../utils.js'
import { saveBlob } from '../download.js'
import InvoiceApi from '../../api/InvoiceApi.ts'
import {
  PAGE_SIZE, INVOICE_STATUS, SOURCE_TYPES, CUSTOMER_TYPES, DELIVERY_FILTER,
  statusTone, deliveryTone, openInvoice, searchShowrooms, searchCustomers, customerLabel,
  cleanQuery, usePagedList, useDebounced,
} from './invoiceShared.js'

const invoiceApi = new InvoiceApi()
const fetchInvoices = (q) => invoiceApi.getInvoicesHistory(q)
const fetchVoided = (q) => invoiceApi.listVoidedInvoices(q)
const fetchCreditNotes = (q) => invoiceApi.listCreditNotes(q)

const TABS = [
  { value: 'invoices', label: 'All invoices', icon: 'file-text' },
  { value: 'voided', label: 'Voided', icon: 'ban' },
  { value: 'credit', label: 'Credit notes', icon: 'file-minus' },
]

const CREDIT_REASON_LABEL = {
  PRICING_ERROR: 'Pricing error',
  OVERCHARGE: 'Overcharge',
  DISCOUNT_GRANTED_AFTER_ISSUE: 'Discount after issue',
  DUPLICATE_BILLING: 'Duplicate billing',
  GOODWILL: 'Goodwill',
  OTHER: 'Other',
}

const val = (e) => (e?.target ? e.target.value : e)
const muted = (t) => <span style={{ color: 'var(--text-muted)' }}>{t}</span>

/** Filters shared by the three tabs: search, showroom, customer, date range. */
function useCommonFilters() {
  const [search, setSearch] = useState('')
  const [showroom, setShowroom] = useState(null)
  const [customer, setCustomer] = useState(null)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const q = useDebounced(search.trim())
  const dateError = from && to && to < from ? 'Must be on or after From' : undefined
  return { search, setSearch, showroom, setShowroom, customer, setCustomer, from, setFrom, to, setTo, q, dateError }
}

function CommonFilterBar({ f, onChange, searchHint }) {
  const wrap = (fn) => (v) => { onChange(); fn(v) }
  return (
    <>
      <Input label="Search" placeholder={searchHint} value={f.search} onChange={(e) => wrap(f.setSearch)(e.target.value)} />
      <SearchableSelect
        label="Showroom"
        value={f.showroom}
        onChange={wrap(f.setShowroom)}
        fetcher={searchShowrooms}
        getOptionLabel={(l) => l.name || l.code}
        getOptionValue={(l) => l.id}
        placeholder="All showrooms"
        width={190}
      />
      <SearchableSelect
        label="Customer"
        value={f.customer}
        onChange={wrap(f.setCustomer)}
        fetcher={searchCustomers}
        getOptionLabel={customerLabel}
        getOptionValue={(c) => c.id}
        placeholder="All customers"
        width={210}
      />
      <Input label="From" type="date" value={f.from} onChange={(e) => wrap(f.setFrom)(e.target.value)} />
      <Input label="To" type="date" value={f.to} onChange={(e) => wrap(f.setTo)(e.target.value)} error={f.dateError} />
    </>
  )
}

function InvoicesTab({ shell, onNavigate }) {
  const { showToast } = useStore()
  const f = useCommonFilters()
  const [status, setStatus] = useState('')
  const [sourceType, setSourceType] = useState('')
  const [customerType, setCustomerType] = useState('')
  const [delivery, setDelivery] = useState('')
  const [page, setPage] = useState(0)
  const [exporting, setExporting] = useState(false)

  const filters = {
    q: f.q,
    status,
    sourceType,
    customerType,
    delivery,
    locationId: f.showroom?.id,
    customerId: f.customer?.id,
    from: f.dateError ? undefined : f.from,
    to: f.dateError ? undefined : f.to,
  }
  const { data, items, summary: s, loading } = usePagedList(fetchInvoices, { ...filters, page, size: PAGE_SIZE }, 'Could not load invoices')

  async function exportZip() {
    setExporting(true)
    try {
      const blob = await invoiceApi.exportInvoicesZip(cleanQuery(filters))
      saveBlob(blob, `invoices-${new Date().toISOString().slice(0, 10)}.zip`, 'application/zip')
    } catch (e) {
      showToast('Could not export invoices', e.message, true)
    } finally {
      setExporting(false)
    }
  }

  const columns = [
    { key: 'number', label: 'Invoice', width: 110, mono: true, render: (r) => r.number || muted('Draft') },
    { key: 'issued', label: 'Issued', width: 110, render: (r) => (r.issued ? fmtDate(r.issued) : '—') },
    { key: 'due', label: 'Due', width: 110, render: (r) => (r.due ? fmtDate(r.due) : '—') },
    { key: 'customer', label: 'Customer', width: 190, render: (r) => r.buyerName || r.customer?.name || '—' },
    { key: 'location', label: 'Showroom', width: 160, render: (r) => r.location?.name || '—' },
    { key: 'source', label: 'Source', width: 140, render: (r) => `${r.source || '—'}${r.sourceRef ? ` · ${r.sourceRef}` : ''}` },
    { key: 'total', label: 'Total', width: 130, align: 'right', mono: true, render: (r) => money(r.total) },
    { key: 'paid', label: 'Paid', width: 130, align: 'right', mono: true, render: (r) => money(r.paid) },
    { key: 'balance', label: 'Balance', width: 130, align: 'right', mono: true, render: (r) => money(r.balance) },
    { key: 'status', label: 'Status', width: 130, render: (r) => <Badge tone={statusTone(r.displayStatus || r.status)}>{r.displayStatus || r.status}</Badge> },
    { key: 'delivery', label: 'Email', width: 120, render: (r) => <Badge tone={deliveryTone(r.delivery)}>{r.delivery || '—'}</Badge> },
  ]

  return (
    <ReportShell
      {...shell}
      headerActions={
        <Button variant="secondary" iconLeft="download" onClick={exportZip} disabled={exporting || !data?.totalItems}>
          {exporting ? 'Preparing ZIP…' : 'Export PDFs (ZIP)'}
        </Button>
      }
      stats={[
        { label: 'Invoices on file', value: fmt(s.invoicesOnFile ?? 0), hint: `${fmt(s.fromPos ?? 0)} from POS · ${fmt(s.fromProForma ?? 0)} from pro-forma` },
        { label: 'Combined value', value: moneyShort(s.combinedValue) },
        { label: 'Outstanding', value: moneyShort(s.outstanding), tone: s.outstanding ? 'warning' : undefined },
        { label: 'Overdue', value: moneyShort(s.overdue), tone: s.overdue ? 'negative' : undefined },
      ]}
      columns={columns}
      rows={items}
      tableTitle="Invoices"
      onRowClick={(r) => openInvoice(onNavigate, r.id)}
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <CommonFilterBar f={f} onChange={() => setPage(0)} searchHint="INV-12, TXN-30, customer…" />
            <Select label="Source" options={SOURCE_TYPES} value={sourceType} onChange={(e) => { setPage(0); setSourceType(val(e)) }} />
            <Select label="Customer type" options={CUSTOMER_TYPES} value={customerType} onChange={(e) => { setPage(0); setCustomerType(val(e)) }} />
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Segmented options={INVOICE_STATUS} value={status} onChange={(v) => { setPage(0); setStatus(v) }} size="sm" />
            <Segmented options={DELIVERY_FILTER.map((d) => (d.value ? d : { ...d, label: 'Any email' }))} value={delivery} onChange={(v) => { setPage(0); setDelivery(v) }} size="sm" />
          </div>
        </div>
      }
      emptyTitle="No invoices"
      emptyDescription="No invoice matches these filters."
      footnote="Invoices are created from completed POS sales and from pro-formas. Click a row to open the invoice. The ZIP export holds one PDF per invoice matching the current filters."
    >
      {loading && <Loader label="Loading invoices…" />}
    </ReportShell>
  )
}

function VoidedTab({ shell, onNavigate }) {
  const f = useCommonFilters()
  const [page, setPage] = useState(0)
  const { data, items, loading } = usePagedList(
    fetchVoided,
    { q: f.q, locationId: f.showroom?.id, customerId: f.customer?.id, from: f.dateError ? undefined : f.from, to: f.dateError ? undefined : f.to, page, size: PAGE_SIZE },
    'Could not load voided invoices',
  )

  const columns = [
    { key: 'number', label: 'Invoice', width: 110, mono: true, render: (r) => r.number || '—' },
    { key: 'customer', label: 'Customer', width: 200, render: (r) => r.customer || '—' },
    { key: 'issued', label: 'Issued', width: 110, render: (r) => (r.issued ? fmtDate(r.issued) : '—') },
    { key: 'total', label: 'Total', width: 130, align: 'right', mono: true, render: (r) => money(r.total) },
    { key: 'voidReason', label: 'Reason', width: 260, render: (r) => r.voidReason || '—' },
    { key: 'voidedBy', label: 'Voided by', width: 160, render: (r) => r.voidedBy?.name || '—' },
    { key: 'voidedAt', label: 'Voided on', width: 160, render: (r) => (r.voidedAt ? fmtDateTime(r.voidedAt) : '—') },
    { key: 'replacedBy', label: 'Replaced by', width: 120, mono: true, render: (r) => r.replacedBy?.number || r.replacedBy?.code || '—' },
  ]

  return (
    <ReportShell
      {...shell}
      stats={[{ label: 'Voided invoices', value: fmt(data?.totalItems ?? 0) }]}
      columns={columns}
      rows={items}
      tableTitle="Voided invoices"
      onRowClick={(r) => openInvoice(onNavigate, r.id)}
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <CommonFilterBar f={f} onChange={() => setPage(0)} searchHint="INV-12 or customer" />
        </div>
      }
      emptyTitle="No voided invoices"
      emptyDescription="Nothing has been voided for these filters."
      footnote="A voided invoice stays on file for audit. If a replacement was issued it is shown in the last column."
    >
      {loading && <Loader label="Loading voided invoices…" />}
    </ReportShell>
  )
}

function CreditNotesTab({ shell, onNavigate }) {
  const { showToast } = useStore()
  const f = useCommonFilters()
  const [page, setPage] = useState(0)
  const [busyId, setBusyId] = useState(null)
  const { data, items, loading } = usePagedList(
    fetchCreditNotes,
    { q: f.q, locationId: f.showroom?.id, customerId: f.customer?.id, from: f.dateError ? undefined : f.from, to: f.dateError ? undefined : f.to, page, size: PAGE_SIZE },
    'Could not load credit notes',
  )

  async function downloadPdf(e, note) {
    e.stopPropagation()
    setBusyId(note.id)
    try {
      const blob = await invoiceApi.fetchCreditNotePdf(note.id)
      saveBlob(blob, `${note.number || 'credit-note'}.pdf`, 'application/pdf')
    } catch (err) {
      showToast('Could not download credit note', err.message, true)
    } finally {
      setBusyId(null)
    }
  }

  const columns = [
    { key: 'number', label: 'Credit note', width: 120, mono: true },
    { key: 'invoice', label: 'Invoice', width: 110, mono: true, render: (r) => r.invoice?.number || r.invoice?.code || '—' },
    { key: 'customer', label: 'Customer', width: 190, render: (r) => r.buyerName || r.customer?.name || '—' },
    { key: 'showroom', label: 'Showroom', width: 160, render: (r) => r.showroom || '—' },
    { key: 'reason', label: 'Reason', width: 200, render: (r) => `${CREDIT_REASON_LABEL[r.reason] || r.reason || '—'}${r.reasonNote ? ` — ${r.reasonNote}` : ''}` },
    { key: 'total', label: 'Credited', width: 130, align: 'right', mono: true, render: (r) => money(r.total) },
    { key: 'appliedToInvoice', label: 'Applied', width: 130, align: 'right', mono: true, render: (r) => money(r.appliedToInvoice) },
    { key: 'excessRefunded', label: 'Refunded', width: 130, align: 'right', mono: true, render: (r) => money(r.excessRefunded) },
    { key: 'issuedBy', label: 'Issued by', width: 150, render: (r) => r.issuedBy?.name || '—' },
    { key: 'issuedAt', label: 'Issued on', width: 150, render: (r) => (r.issuedAt ? fmtDateTime(r.issuedAt) : '—') },
    {
      key: 'pdf', label: '', width: 90, render: (r) => (
        <Button size="sm" variant="ghost" iconLeft="download" disabled={busyId === r.id} onClick={(e) => downloadPdf(e, r)}>PDF</Button>
      ),
    },
  ]

  return (
    <ReportShell
      {...shell}
      stats={[{ label: 'Credit notes', value: fmt(data?.totalItems ?? 0) }]}
      columns={columns}
      rows={items}
      tableTitle="Credit notes"
      onRowClick={(r) => openInvoice(onNavigate, r.invoice?.id)}
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <CommonFilterBar f={f} onChange={() => setPage(0)} searchHint="CN-3, INV-12 or customer" />
        </div>
      }
      emptyTitle="No credit notes"
      emptyDescription="No credit note matches these filters. Credit notes are raised from an invoice's details page."
      footnote="Click a row to open the invoice the credit note was raised against."
    >
      {loading && <Loader label="Loading credit notes…" />}
    </ReportShell>
  )
}

export default function InvoiceHistory({ leaf, moduleLabel, parentLabel, onNavigate }) {
  const [tab, setTab] = useState('invoices')
  const shell = {
    wide: true,
    crumbs: [moduleLabel, parentLabel].filter(Boolean),
    title: leaf?.label || 'Invoice History',
    icon: leaf?.icon || 'history',
    description: 'Every invoice on file, voided invoices and credit notes. Click an invoice to open it.',
    tabs: TABS,
    tab,
    onTabChange: setTab,
  }
  if (tab === 'voided') return <VoidedTab shell={shell} onNavigate={onNavigate} />
  if (tab === 'credit') return <CreditNotesTab shell={shell} onNavigate={onNavigate} />
  return <InvoicesTab shell={shell} onNavigate={onNavigate} />
}
