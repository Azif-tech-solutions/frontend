// InvoiceDelivery.jsx — Invoicing › Invoice Delivery
// Email status of every issued invoice (GET /invoicing/deliveries). Click a row
// to (re)send it by email (POST /invoicing/invoices/{id}/deliveries) or open it.
import { useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { MetaRow } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDate, fmtDateTime, money, moneyShort } from '../utils.js'
import InvoiceApi from '../../api/InvoiceApi.ts'
import {
  PAGE_SIZE, DELIVERY_FILTER, deliveryTone, openInvoice, searchShowrooms,
  usePagedList, useDebounced,
} from './invoiceShared.js'

const invoiceApi = new InvoiceApi()
const fetchDeliveries = (q) => invoiceApi.listDeliveries(q)

const TEMPLATES = [
  { value: 'STANDARD', label: 'Standard invoice email' },
  { value: 'REMINDER', label: 'Payment reminder' },
]
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const val = (e) => (e?.target ? e.target.value : e)

function SendDialog({ row, onClose, onSent, onOpen }) {
  const { showToast } = useStore()
  const [email, setEmail] = useState(row?.email || '')
  const [template, setTemplate] = useState(row?.deliveryCode === 'SENT' ? 'REMINDER' : 'STANDARD')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const emailError = email.trim() && !EMAIL_RE.test(email.trim()) ? 'Enter a valid email address' : undefined
  const canSend = !!email.trim() && !emailError && !busy

  async function send() {
    if (!canSend) return
    setBusy(true)
    try {
      await invoiceApi.createInvoiceDelivery(row.invoiceId, { recipientEmail: email.trim(), template, message: message.trim() || undefined })
      showToast('Email queued', `${row.number} will be sent to ${email.trim()}.`)
      onSent()
    } catch (e) {
      showToast('Could not send invoice', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open
      width={540}
      title={`Email ${row.number}`}
      description={`${row.customer || '—'} · ${money(row.total)}`}
      onClose={() => !busy && onClose()}
      footer={
        <>
          <Button variant="ghost" iconLeft="external-link" onClick={onOpen} disabled={busy}>Open invoice</Button>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button iconLeft="send" onClick={send} disabled={!canSend}>{busy ? 'Sending…' : 'Send email'}</Button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <MetaRow label="Last status" value={<Badge tone={deliveryTone(row.deliveryCode || row.delivery)}>{row.delivery || '—'}</Badge>} />
          <MetaRow label="Attempts" value={fmt(row.attempts || 0)} />
          <MetaRow label="Last attempt" value={row.lastAttemptAt ? fmtDateTime(row.lastAttemptAt) : '—'} />
        </div>
        <Input label="Send to *" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="customer@example.com" error={emailError} />
        <Select label="Template" options={TEMPLATES} value={template} onChange={(e) => setTemplate(val(e))} />
        <Input label="Message (optional)" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Added above the invoice in the email" />
      </div>
    </Dialog>
  )
}

export default function InvoiceDelivery({ leaf, moduleLabel, parentLabel, onNavigate }) {
  const [search, setSearch] = useState('')
  const [delivery, setDelivery] = useState('')
  const [showroom, setShowroom] = useState(null)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(0)
  const [sending, setSending] = useState(null)
  const q = useDebounced(search.trim())
  const dateError = from && to && to < from ? 'Must be on or after From' : undefined

  const { data, items, summary: s, loading, reload } = usePagedList(
    fetchDeliveries,
    { q, delivery, locationId: showroom?.id, from: dateError ? undefined : from, to: dateError ? undefined : to, page, size: PAGE_SIZE },
    'Could not load deliveries',
  )

  const columns = [
    { key: 'number', label: 'Invoice', width: 110, mono: true },
    { key: 'issued', label: 'Issued', width: 110, render: (r) => (r.issued ? fmtDate(r.issued) : '—') },
    { key: 'customer', label: 'Customer', width: 200 },
    { key: 'email', label: 'Email', width: 220, render: (r) => r.email || <span style={{ color: 'var(--text-muted)' }}>No email on file</span> },
    { key: 'showroom', label: 'Showroom', width: 160, render: (r) => r.showroom || '—' },
    { key: 'total', label: 'Total', width: 130, align: 'right', mono: true, render: (r) => money(r.total) },
    { key: 'delivery', label: 'Status', width: 130, render: (r) => <Badge tone={deliveryTone(r.deliveryCode || r.delivery)}>{r.delivery || '—'}</Badge> },
    { key: 'attempts', label: 'Attempts', width: 90, align: 'right', mono: true, render: (r) => fmt(r.attempts || 0) },
    { key: 'lastAttemptAt', label: 'Last attempt', width: 160, render: (r) => (r.lastAttemptAt ? fmtDateTime(r.lastAttemptAt) : '—') },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel].filter(Boolean)}
      title={leaf?.label || 'Invoice Delivery'}
      icon={leaf?.icon || 'mail'}
      description="Whether each issued invoice reached the customer by email. Click a row to send it again, send a payment reminder or open the invoice."
      stats={[
        { label: 'Issued', value: fmt(s.issued ?? 0) },
        { label: 'Delivered', value: fmt(s.delivered ?? 0), hint: `${s.deliveredPct ?? 0}% of issued` },
        { label: 'Failed', value: fmt(s.failed ?? 0), tone: s.failed ? 'negative' : undefined },
        { label: 'No email on file', value: fmt(s.noEmailCount ?? 0), hint: moneyShort(s.noEmailValue), tone: s.noEmailCount ? 'warning' : undefined },
      ]}
      columns={columns}
      rows={items.map((r) => ({ ...r, id: r.invoiceId }))}
      tableTitle="Invoice emails"
      onRowClick={setSending}
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Input label="Search" placeholder="INV-12, customer or email" value={search} onChange={(e) => { setPage(0); setSearch(e.target.value) }} />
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
          <Input label="Issued from" type="date" value={from} onChange={(e) => { setPage(0); setFrom(e.target.value) }} />
          <Input label="Issued to" type="date" value={to} onChange={(e) => { setPage(0); setTo(e.target.value) }} error={dateError} />
          <Segmented options={DELIVERY_FILTER} value={delivery} onChange={(v) => { setPage(0); setDelivery(v) }} size="sm" />
        </div>
      }
      emptyTitle="No invoice emails"
      emptyDescription="No issued invoice matches these filters."
      footnote="Invoices with no email on file can still be sent by typing an address. To save the address for next time, update the customer's record."
    >
      {loading && <Loader label="Loading deliveries…" />}
      {sending && (
        <SendDialog
          key={sending.invoiceId}
          row={sending}
          onClose={() => setSending(null)}
          onSent={() => { setSending(null); reload() }}
          onOpen={() => openInvoice(onNavigate, sending.invoiceId)}
        />
      )}
    </ReportShell>
  )
}
