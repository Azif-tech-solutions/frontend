// DebtorsList.jsx — Menu › Debtors List (PRD 5.8.3)
// One row per customer with an open balance (GET /invoicing/debtors). Click a
// debtor to see their account and invoice history (GET /invoicing/debtors/{id});
// click an invoice there to open it.
import { useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import { ReportTable } from '../../ds/components/data/ReportTable.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { Panel, MetaRow, Callout } from '../shells/Page.jsx'
import { fmt, fmtDate, fmtDateTime, money, moneyShort } from '../utils.js'
import InvoiceApi from '../../api/InvoiceApi.ts'
import {
  PAGE_SIZE, AGEING, CUSTOMER_TYPES, CUSTOMER_TYPE_LABEL, statusTone, openInvoice,
  searchShowrooms, usePagedList, useDebounced,
} from '../invoicing/invoiceShared.js'

const invoiceApi = new InvoiceApi()
const fetchDebtors = (q) => invoiceApi.listDebtors(q)
const DETAIL_SIZE = 20

const AGEING_TONE = { NOT_DUE: 'neutral', WITHIN_30: 'warning', DAYS_31_60: 'danger', OVER_60: 'danger' }
const val = (e) => (e?.target ? e.target.value : e)

/** One debtor's account and invoices, newest first. */
function DebtorDetail({ debtor, onClose, onNavigate }) {
  const [openOnly, setOpenOnly] = useState(false)
  const [page, setPage] = useState(0)
  const customerId = debtor.customer?.id
  const [fetcher] = useState(() => (q) => invoiceApi.getDebtor(customerId, q))
  const { data, loading } = usePagedList(fetcher, { openOnly: openOnly || undefined, page, size: DETAIL_SIZE }, 'Could not load debtor')

  const acct = data?.account || {}
  const tx = data?.transactions || {}
  const rows = tx.items || []

  return (
    <Dialog
      open
      width={860}
      title={`${debtor.customer?.name || 'Debtor'}${debtor.customer?.code ? ` · ${debtor.customer.code}` : ''}`}
      description={`${CUSTOMER_TYPE_LABEL[debtor.customer?.type] || ''}${debtor.phone ? ` · ${debtor.phone}` : ''}${debtor.location?.name ? ` · ${debtor.location.name}` : ''}`}
      onClose={onClose}
      footer={<Button variant="secondary" onClick={onClose}>Close</Button>}
    >
      {!data ? (
        <Loader label="Loading account…" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {data.warning && <Callout tone="warning" title="Credit warning">{data.warning}</Callout>}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 24px' }}>
            <MetaRow label="Total invoiced" value={money(acct.totalInvoiced)} mono />
            <MetaRow label="Total paid" value={money(acct.totalPaid)} mono />
            <MetaRow label="Total credited" value={money(acct.totalCredited)} mono />
            <MetaRow label="Outstanding" value={money(acct.outstanding)} mono />
            <MetaRow label="Credit limit" value={acct.creditLimit ? money(acct.creditLimit) : 'None'} mono />
            <MetaRow label="Over limit" value={acct.overLimit ? <Badge tone="danger">Yes</Badge> : <Badge tone="success">No</Badge>} />
            <MetaRow label="Open invoices" value={fmt(acct.openInvoices)} />
            <MetaRow label="Last payment" value={acct.lastPaymentAt ? fmtDateTime(acct.lastPaymentAt) : 'Never'} />
            {debtor.correspondent?.name && <MetaRow label="Correspondent" value={debtor.correspondent.name} />}
          </div>
          <Panel
            title="Invoices"
            description={`${fmt(tx.totalItems || 0)} in all · click one to open it`}
            padding={0}
            actions={
              <Segmented
                options={[{ value: 'all', label: 'All' }, { value: 'open', label: 'Open only' }]}
                value={openOnly ? 'open' : 'all'}
                onChange={(v) => { setPage(0); setOpenOnly(v === 'open') }}
                size="sm"
              />
            }
          >
            <ReportTable
              columns={[
                { key: 'invoice', label: 'Invoice', width: 100, mono: true, render: (r) => r.invoice?.number || '—' },
                { key: 'date', label: 'Date', width: 110, render: (r) => (r.date ? fmtDate(r.date) : '—') },
                { key: 'description', label: 'Description', width: 220 },
                { key: 'value', label: 'Value', width: 120, align: 'right', mono: true, render: (r) => money(r.value) },
                { key: 'paid', label: 'Paid', width: 120, align: 'right', mono: true, render: (r) => money(r.paid) },
                { key: 'balance', label: 'Balance', width: 120, align: 'right', mono: true, render: (r) => money(r.balance) },
                { key: 'dueDate', label: 'Due', width: 110, render: (r) => (r.dueDate ? fmtDate(r.dueDate) : '—') },
                { key: 'status', label: 'Status', width: 110, render: (r) => <Badge tone={statusTone(r.status)}>{r.status || '—'}</Badge> },
              ]}
              rows={rows}
              rowKey={(r, i) => r.invoice?.id || i}
              onRowClick={(r) => openInvoice(onNavigate, r.invoice?.id)}
              pagination={{ page, pageCount: tx.totalPages || 0, pageSize: DETAIL_SIZE, total: tx.totalItems || 0, onPage: (p) => !loading && setPage(p) }}
              stickyHeader={false}
              style={{ border: 'none', borderRadius: 0 }}
            />
          </Panel>
        </div>
      )}
    </Dialog>
  )
}

export default function DebtorsList({ leaf, moduleLabel, parentLabel, onNavigate }) {
  const [search, setSearch] = useState('')
  const [ageing, setAgeing] = useState('')
  const [customerType, setCustomerType] = useState('')
  const [showroom, setShowroom] = useState(null)
  const [overLimitOnly, setOverLimitOnly] = useState(false)
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState(null)
  const q = useDebounced(search.trim())

  const { data, items, summary: s, loading } = usePagedList(
    fetchDebtors,
    { q, ageing, customerType, locationId: showroom?.id, overLimitOnly: overLimitOnly || undefined, page, size: PAGE_SIZE },
    'Could not load debtors',
  )
  const reset = (fn) => (v) => { setPage(0); fn(v) }

  const columns = [
    { key: 'customer', label: 'Customer', width: 220, render: (r) => `${r.customer?.name || '—'}${r.customer?.code ? ` · ${r.customer.code}` : ''}` },
    { key: 'type', label: 'Type', width: 150, render: (r) => CUSTOMER_TYPE_LABEL[r.customer?.type] || '—' },
    { key: 'phone', label: 'Phone', width: 140, mono: true, render: (r) => r.phone || '—' },
    { key: 'location', label: 'Showroom', width: 160, render: (r) => r.location?.name || '—' },
    { key: 'correspondent', label: 'Correspondent', width: 170, render: (r) => r.correspondent?.name || '—' },
    { key: 'openInvoices', label: 'Open inv.', width: 90, align: 'right', mono: true, render: (r) => fmt(r.openInvoices) },
    { key: 'outstanding', label: 'Outstanding', width: 140, align: 'right', mono: true, render: (r) => money(r.outstanding) },
    {
      key: 'creditLimit', label: 'Credit limit', width: 150, align: 'right', mono: true, render: (r) => (
        <span style={{ color: r.overLimit ? 'var(--danger)' : undefined }}>{r.creditLimit ? money(r.creditLimit) : 'None'}{r.overLimit ? ' ▲' : ''}</span>
      ),
    },
    { key: 'ageing', label: 'Oldest', width: 150, render: (r) => <Badge tone={AGEING_TONE[r.ageing] || 'neutral'}>{r.ageingLabel || `${r.oldestInvoiceDays} days`}</Badge> },
    { key: 'lastPaymentAt', label: 'Last payment', width: 130, render: (r) => (r.lastPaymentAt ? fmtDate(r.lastPaymentAt) : 'Never') },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel].filter(Boolean)}
      title={leaf?.label || 'Debtors List'}
      icon={leaf?.icon || 'file-warning'}
      description="Every customer and dealer who still owes money on issued invoices. Click a debtor to see their account and invoices."
      stats={[
        { label: 'Debtors', value: fmt(s.debtors ?? 0) },
        { label: 'Total outstanding', value: moneyShort(s.outstandingTotal), tone: s.outstandingTotal ? 'warning' : undefined },
        { label: 'Over credit limit', value: fmt(s.overLimitCount ?? 0), tone: s.overLimitCount ? 'negative' : undefined },
      ]}
      columns={columns}
      rows={items.map((r) => ({ ...r, id: r.customer?.id }))}
      tableTitle="Debtors"
      onRowClick={setOpen}
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Input label="Search" placeholder="Name, code or phone" value={search} onChange={(e) => { setPage(0); setSearch(e.target.value) }} />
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
            <Select label="Customer type" options={CUSTOMER_TYPES} value={customerType} onChange={(e) => { setPage(0); setCustomerType(val(e)) }} />
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Segmented options={AGEING.map((a) => (a.value ? a : { ...a, label: 'Any age' }))} value={ageing} onChange={reset(setAgeing)} size="sm" />
            <Segmented
              options={[{ value: 'all', label: 'All debtors' }, { value: 'over', label: 'Over limit only' }]}
              value={overLimitOnly ? 'over' : 'all'}
              onChange={(v) => { setPage(0); setOverLimitOnly(v === 'over') }}
              size="sm"
            />
          </div>
        </div>
      }
      emptyTitle="No debtors"
      emptyDescription="No customer owes money for these filters."
      footnote="Ageing is taken from each debtor's oldest unpaid invoice. A customer with no credit limit is over limit as soon as they owe anything."
    >
      {loading && <Loader label="Loading debtors…" />}
      {open && <DebtorDetail key={open.customer?.id} debtor={open} onClose={() => setOpen(null)} onNavigate={onNavigate} />}
    </ReportShell>
  )
}
