// InvoiceStatus.jsx — Invoicing › Invoice Status & Payment
// Receivables: every issued invoice that still has a balance, with ageing
// (GET /invoicing/receivables). Click a row to open the invoice and record a
// payment, send a reminder or raise a credit note.
import { useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { ReportTable } from '../../ds/components/data/ReportTable.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { Panel } from '../shells/Page.jsx'
import { fmt, fmtDate, money, moneyShort } from '../utils.js'
import InvoiceApi from '../../api/InvoiceApi.ts'
import {
  PAGE_SIZE, AGEING, AGEING_LABEL, CUSTOMER_TYPES, CUSTOMER_TYPE_LABEL,
  statusTone, openInvoice, searchShowrooms, searchCustomers, customerLabel,
  usePagedList, useDebounced,
} from './invoiceShared.js'

const invoiceApi = new InvoiceApi()
const fetchReceivables = (q) => invoiceApi.listReceivables(q)

const STATUS = [
  { value: '', label: 'All open' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'PARTIALLY_PAID', label: 'Part paid' },
  { value: 'ISSUED', label: 'Not yet due' },
]
const AGEING_TONE = { NOT_DUE: 'neutral', WITHIN_30: 'warning', DAYS_31_60: 'danger', OVER_60: 'danger' }

const val = (e) => (e?.target ? e.target.value : e)

export default function InvoiceStatus({ leaf, moduleLabel, parentLabel, onNavigate }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [ageingBucket, setAgeingBucket] = useState('')
  const [customerType, setCustomerType] = useState('')
  const [showroom, setShowroom] = useState(null)
  const [customer, setCustomer] = useState(null)
  const [page, setPage] = useState(0)
  const q = useDebounced(search.trim())

  const { data, items, summary: s, loading } = usePagedList(
    fetchReceivables,
    { q, status, ageingBucket, customerType, locationId: showroom?.id, customerId: customer?.id, page, size: PAGE_SIZE },
    'Could not load receivables',
  )
  const reset = (fn) => (v) => { setPage(0); fn(v) }
  const byCustomer = s.outstandingByCustomer || []

  const columns = [
    { key: 'number', label: 'Invoice', width: 110, mono: true },
    { key: 'customer', label: 'Customer', width: 200, render: (r) => r.buyerName || r.customer?.name || '—' },
    { key: 'customerType', label: 'Type', width: 150, render: (r) => CUSTOMER_TYPE_LABEL[r.customerType] || '—' },
    { key: 'showroom', label: 'Showroom', width: 160, render: (r) => r.showroom || '—' },
    { key: 'issued', label: 'Issued', width: 110, render: (r) => (r.issued ? fmtDate(r.issued) : '—') },
    { key: 'due', label: 'Due', width: 110, render: (r) => (r.due ? fmtDate(r.due) : '—') },
    { key: 'total', label: 'Total', width: 130, align: 'right', mono: true, render: (r) => money(r.total) },
    { key: 'paid', label: 'Paid', width: 130, align: 'right', mono: true, render: (r) => money(r.paid) },
    { key: 'credited', label: 'Credited', width: 120, align: 'right', mono: true, render: (r) => money(r.credited) },
    { key: 'balance', label: 'Balance', width: 130, align: 'right', mono: true, render: (r) => money(r.balance) },
    { key: 'status', label: 'Status', width: 120, render: (r) => <Badge tone={statusTone(r.status)}>{r.status || '—'}</Badge> },
    {
      key: 'ageing', label: 'Ageing', width: 150, render: (r) => (
        <Badge tone={AGEING_TONE[r.ageingBucket] || 'neutral'}>
          {r.daysOverdue > 0 ? `${r.daysOverdue} days overdue` : AGEING_LABEL[r.ageingBucket] || 'Not yet due'}
        </Badge>
      ),
    },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel].filter(Boolean)}
      title={leaf?.label || 'Invoice Status & Payment'}
      icon={leaf?.icon || 'badge-dollar-sign'}
      description="Issued invoices that still have money owing, with how late each one is. Click an invoice to record a payment, email a reminder or raise a credit note."
      stats={[
        { label: 'Outstanding', value: moneyShort(s.outstandingTotal), hint: `${fmt(s.outstandingCount ?? 0)} invoices` },
        { label: 'Overdue', value: moneyShort(s.overdueTotal), hint: `${fmt(s.overdueCount ?? 0)} invoices`, tone: s.overdueTotal ? 'negative' : undefined },
        { label: 'Part paid', value: moneyShort(s.partiallyPaidTotal), hint: `${fmt(s.partiallyPaidCount ?? 0)} invoices` },
        { label: 'Voided', value: fmt(s.voidedCount ?? 0) },
      ]}
      columns={columns}
      rows={items}
      tableTitle="Open invoices"
      onRowClick={(r) => openInvoice(onNavigate, r.id)}
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Input label="Search" placeholder="INV-12 or customer" value={search} onChange={(e) => { setPage(0); setSearch(e.target.value) }} />
            <SearchableSelect
              label="Showroom"
              value={showroom}
              onChange={reset(setShowroom)}
              fetcher={searchShowrooms}
              getOptionLabel={(l) => l.name || l.code}
              getOptionValue={(l) => l.id}
              placeholder="All showrooms"
              width={190}
            />
            <SearchableSelect
              label="Customer"
              value={customer}
              onChange={reset(setCustomer)}
              fetcher={searchCustomers}
              getOptionLabel={customerLabel}
              getOptionValue={(c) => c.id}
              placeholder="All customers"
              width={210}
            />
            <Select label="Customer type" options={CUSTOMER_TYPES} value={customerType} onChange={(e) => { setPage(0); setCustomerType(val(e)) }} />
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Segmented options={STATUS} value={status} onChange={reset(setStatus)} size="sm" />
            <Segmented options={AGEING.map((a) => (a.value ? a : { ...a, label: 'Any age' }))} value={ageingBucket} onChange={reset(setAgeingBucket)} size="sm" />
          </div>
        </div>
      }
      emptyTitle="Nothing owing"
      emptyDescription="No open invoice matches these filters."
      footnote="Ageing counts days past the due date. Payments recorded by POS or transfer stay pending until confirmed under Account › POS/Fund Transfer Confirmation."
    >
      {loading && <Loader label="Loading receivables…" />}
      {byCustomer.length > 0 && (
        <Panel title="Owing by customer" description="Across all open invoices, largest first" padding={0}>
          <ReportTable
            columns={[
              { key: 'customer', label: 'Customer', width: 260 },
              { key: 'invoiceCount', label: 'Open invoices', width: 140, align: 'right', mono: true, render: (r) => fmt(r.invoiceCount) },
              { key: 'balance', label: 'Balance', width: 160, align: 'right', mono: true, render: (r) => money(r.balance) },
            ]}
            rows={[...byCustomer].sort((a, b) => (b.balance || 0) - (a.balance || 0))}
            rowKey={(r) => r.customerId}
            onRowClick={(r) => { setPage(0); setCustomer({ id: r.customerId, name: r.customer }) }}
            stickyHeader={false}
            style={{ border: 'none', borderRadius: 0 }}
          />
        </Panel>
      )}
    </ReportShell>
  )
}
