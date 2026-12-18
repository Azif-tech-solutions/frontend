// InvoiceGeneration.jsx — Invoicing › Invoice Generation
// The backend creates invoices itself: a completed POS sale is invoiced at once
// and a pro-forma produces a draft. This page is where those drafts are
// reviewed and issued (GET /invoicing/invoices?status=DRAFT), and where the
// invoice for any sale or pro-forma can be found by its reference
// (GET /invoicing/invoices/lookup-source?ref=TXN-…|PF-…).
import { useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { Panel, Callout } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, money, moneyShort } from '../utils.js'
import InvoiceApi from '../../api/InvoiceApi.ts'
import {
  PAGE_SIZE, statusTone, openInvoice, searchShowrooms, usePagedList, useDebounced,
} from './invoiceShared.js'

const invoiceApi = new InvoiceApi()
const fetchInvoices = (q) => invoiceApi.getInvoicesHistory(q)

/** Find the invoice behind a sale (TXN-…) or pro-forma (PF-…) reference. */
function SourceLookup({ onNavigate }) {
  const { showToast } = useStore()
  const [ref, setRef] = useState('')
  const [busy, setBusy] = useState(false)
  const [notFound, setNotFound] = useState('')

  async function find(e) {
    e?.preventDefault()
    const r = ref.trim().toUpperCase()
    if (!r) return
    setBusy(true)
    setNotFound('')
    try {
      const res = await invoiceApi.lookupInvoiceBySource(r)
      if (res?.data?.id) openInvoice(onNavigate, res.data.id)
      else setNotFound(r)
    } catch (err) {
      if (/not.?found|404/i.test(err.message || '')) setNotFound(r)
      else showToast('Could not look up the invoice', err.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel title="Find the invoice for a sale or pro-forma" description="Type the sale reference (TXN-…) or the pro-forma number (PF-…).">
      <form onSubmit={find} style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
        <Input label="Sale or pro-forma reference" placeholder="TXN-28 or PF-8" value={ref} onChange={(e) => { setRef(e.target.value); setNotFound('') }} />
        <Button type="submit" iconLeft="search" disabled={busy || !ref.trim()}>{busy ? 'Looking…' : 'Find invoice'}</Button>
      </form>
      {notFound && (
        <div style={{ marginTop: 12 }}>
          <Callout tone="warning" title={`No invoice for ${notFound}`}>
            Check the reference. A pro-forma is only invoiced once it is converted, and a sale only once it is completed.
          </Callout>
        </div>
      )}
    </Panel>
  )
}

export default function InvoiceGeneration({ leaf, moduleLabel, parentLabel, onNavigate }) {
  const [search, setSearch] = useState('')
  const [showroom, setShowroom] = useState(null)
  const [page, setPage] = useState(0)
  const q = useDebounced(search.trim())

  const { data, items, loading } = usePagedList(
    fetchInvoices,
    { status: 'DRAFT', q, locationId: showroom?.id, page, size: PAGE_SIZE },
    'Could not load draft invoices',
  )
  const pageValue = items.reduce((sum, r) => sum + (Number(r.total) || 0), 0)

  const columns = [
    { key: 'source', label: 'From', width: 150, render: (r) => `${r.source || '—'}${r.sourceRef ? ` · ${r.sourceRef}` : ''}` },
    { key: 'customer', label: 'Customer', width: 220, render: (r) => r.buyerName || r.customer?.name || '—' },
    { key: 'location', label: 'Showroom', width: 170, render: (r) => r.location?.name || '—' },
    { key: 'waybills', label: 'Waybills', width: 100, align: 'right', mono: true, render: (r) => fmt(r.waybills?.length || 0) },
    { key: 'total', label: 'Total', width: 140, align: 'right', mono: true, render: (r) => money(r.total) },
    { key: 'status', label: 'Status', width: 110, render: (r) => <Badge tone={statusTone(r.status)}>{r.displayStatus || 'Draft'}</Badge> },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel].filter(Boolean)}
      title={leaf?.label || 'Invoice Generation'}
      icon={leaf?.icon || 'file-plus'}
      description="Invoices are generated automatically from completed sales and converted pro-formas. Review the drafts here and issue them, or find the invoice for any sale or pro-forma."
      stats={[
        { label: 'Drafts waiting', value: fmt(data?.totalItems ?? 0) },
        { label: 'Value on this page', value: moneyShort(pageValue) },
      ]}
      columns={columns}
      rows={items}
      tableTitle="Drafts waiting to be issued"
      onRowClick={(r) => openInvoice(onNavigate, r.id)}
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Input label="Search" placeholder="PF-8 or customer" value={search} onChange={(e) => { setPage(0); setSearch(e.target.value) }} />
          <SearchableSelect
            label="Showroom"
            value={showroom}
            onChange={(v) => { setPage(0); setShowroom(v) }}
            fetcher={searchShowrooms}
            getOptionLabel={(l) => l.name || l.code}
            getOptionValue={(l) => l.id}
            placeholder="All showrooms"
            width={190}
          />
        </div>
      }
      emptyTitle="No drafts waiting"
      emptyDescription="Every generated invoice has been issued."
      footnote="Click a draft to check the buyer details, edit the header (issue date, terms, due date, note), then issue it. Issuing assigns the next invoice number and locks the amounts. Corrections after that need a credit note, or a void and reissue."
    >
      <SourceLookup onNavigate={onNavigate} />
      {loading && <Loader label="Loading drafts…" />}
    </ReportShell>
  )
}
