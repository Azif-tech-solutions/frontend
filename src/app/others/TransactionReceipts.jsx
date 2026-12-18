import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { RegisterShell } from '../shells/RegisterShell.jsx'
import { FormShell } from '../shells/FormShell.jsx'
import { Panel, MetaRow, FieldSet, Callout } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDate, fmtDateTime, money, moneyShort } from '../utils.js'
import { getBaseUrl } from '../../api/config.js'
import DocumentsApi from '../../api/DocumentsApi.js'
import CashierApi from '../../api/CashierApi.jsx'
import AccountApi from '../../api/AccountApi.js'
import CustomerApi from '../../api/CustomerApi.js'
import ShowroomApi from '../../api/ShowroomApi.js'
import TenantApi from '../../api/TenantApi.js'

const documentsApi = new DocumentsApi()
const cashierApi = new CashierApi()
const accountApi = new AccountApi()
const customerApi = new CustomerApi()
const showroomApi = new ShowroomApi()
const tenantApi = new TenantApi()

const PAGE_SIZE = 20

const TABS = [
  { value: 'all', label: 'All documents', icon: 'files' },
  { value: 'INVOICE', label: 'Invoices', icon: 'file-text' },
  { value: 'PRO_FORMA', label: 'Pro-formas', icon: 'file-text' },
  { value: 'WAYBILL', label: 'Waybills', icon: 'truck' },
  { value: 'RECEIPT', label: 'Receipts', icon: 'receipt' },
  { value: 'SALE_RECEIPT', label: 'Sale receipts', icon: 'receipt' },
  { value: 'CREDIT_NOTE', label: 'Credit notes', icon: 'file-text' },
]

const TYPE_TONE = {
  INVOICE: 'brand',
  WAYBILL: 'neutral',
  RECEIPT: 'success',
  SALE_RECEIPT: 'success',
  PRO_FORMA: 'info',
  CREDIT_NOTE: 'warning',
}

const val = (e) => (e?.target ? e.target.value : e?.value ?? e)
const pretty = (s) =>
  String(s || '').toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

// Build a clean absolute URL (avoids double /api or /api/v1)
function pdfHref(url) {
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) return url

  let base = String(getBaseUrl().backendBaseUrl || '').replace(/\/+$/, '')
  let path = url.startsWith('/') ? url : `/${url}`

  // Normalise common double-prefix cases
  if (base.endsWith('/api') && path.startsWith('/api/')) {
    path = path.slice(4) // remove leading /api
  }
  if (base.endsWith('/api/v1') && path.startsWith('/api/v1')) {
    path = path.slice(7) // remove leading /api/v1
  }

  return `${base}${path}`
}

const bankLabel = (b) => (b ? `${b.name}${b.code ? ` (${b.code})` : ''}` : '—')

/* ------------------------------------------------------------------ */
/*  Small shared pieces                                                */
/* ------------------------------------------------------------------ */
function LinesTable({ heads, rows }) {
  const cell = { padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid var(--border-default)' }
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', font: 'var(--type-body)' }}>
        <thead>
          <tr>{heads.map((h) => <th key={h} style={cell}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i}>{cells.map((c, j) => <td key={heads[j]} style={cell}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DetailPage({ crumbs, title, icon, description, onBack, actions, aside, loading, children }) {
  return (
    <>
      {loading && <Loader overlay label="Loading document…" />}
      <FormShell
        wide
        crumbs={crumbs}
        title={title}
        icon={icon}
        description={description}
        submitLabel={null}
        onCancel={onBack}
        headerActions={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {actions}
            <Button variant="ghost" iconLeft="arrow-left" onClick={onBack}>Back to list</Button>
          </div>
        }
        aside={aside}
      >
        {children}
      </FormShell>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Detail: receipt (account receipt)                                  */
/* ------------------------------------------------------------------ */
function ReceiptDetail({ doc, crumbs, onBack, actions }) {
  const { showToast } = useStore()
  const [receipt, setReceipt] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    accountApi
      .getAccountReceipt(doc.sourceId)
      .then((res) => !cancelled && setReceipt(res?.data || null))
      .catch((e) => !cancelled && showToast('Could not load receipt', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [doc.sourceId, showToast])

  if (!receipt) {
    return (
      <DetailPage crumbs={crumbs} title={`Receipt ${doc.ref}`} icon="receipt" onBack={onBack} loading={loading} actions={actions}>
        <Panel title="Details">
          <div style={{ color: 'var(--text-muted)', padding: 12 }}>{loading ? 'Loading…' : 'This receipt could not be loaded.'}</div>
        </Panel>
      </DetailPage>
    )
  }

  return (
    <DetailPage
      crumbs={crumbs}
      title={`Receipt ${receipt.ref}`}
      icon="receipt"
      description={`${pretty(receipt.sourceType) || 'Receipt'} · ${receipt.location?.name || '—'}`}
      onBack={onBack}
      actions={actions}
      aside={
        <Panel title="Summary">
          <MetaRow label="Amount" value={money(receipt.amount || 0)} mono />
          <MetaRow label="Confirmation" value={<Badge tone={receipt.confirmationStatus === 'CONFIRMED' ? 'success' : 'warning'}>{pretty(receipt.confirmationStatus) || '—'}</Badge>} />
          <MetaRow label="Status" value={pretty(receipt.status) || '—'} />
          <MetaRow label="Channel" value={pretty(receipt.channel) || '—'} />
          <MetaRow label="Received" value={receipt.receivedAt ? fmtDateTime(receipt.receivedAt) : '—'} />
        </Panel>
      }
    >
      <Panel title="Payment">
        <FieldSet columns={2}>
          <MetaRow label="Reference" value={receipt.ref || '—'} mono />
          <MetaRow label="Kind" value={pretty(receipt.kind) || '—'} />
          <MetaRow label="Channel" value={pretty(receipt.channel) || '—'} />
          <MetaRow label="Amount" value={money(receipt.amount || 0)} mono />
          <MetaRow label="Income category" value={pretty(receipt.incomeCategory) || '—'} />
          <MetaRow label="Receiving bank" value={bankLabel(receipt.receivingBankAccount)} />
          <MetaRow label="Terminal" value={receipt.terminalRef || '—'} mono />
          <MetaRow label="Payer reference" value={receipt.payerReference || '—'} mono />
          <MetaRow label="Till" value={receipt.cashAccount?.name || '—'} />
        </FieldSet>
      </Panel>
      <Panel title="Customer & source">
        <FieldSet columns={2}>
          <MetaRow label="Customer" value={receipt.customerName || receipt.customer?.name || '—'} />
          <MetaRow label="Code" value={receipt.customer?.code || '—'} mono />
          <MetaRow label="Cashier" value={receipt.cashier?.name || '—'} />
          <MetaRow label="Location" value={receipt.location?.name || '—'} />
          <MetaRow label="Module" value={pretty(receipt.sourceModule) || '—'} />
          <MetaRow label="Source" value={pretty(receipt.sourceType) || '—'} />
          <MetaRow label="Source reference" value={receipt.sourceRef || '—'} mono />
          <MetaRow label="Description" value={receipt.description || '—'} />
        </FieldSet>
      </Panel>
      {(receipt.reviewedBy || receipt.declineNote) && (
        <Panel title="Review">
          <FieldSet columns={2}>
            <MetaRow label="Reviewed by" value={receipt.reviewedBy?.name || '—'} />
            <MetaRow label="Reviewed at" value={receipt.reviewedAt ? fmtDateTime(receipt.reviewedAt) : '—'} />
            <MetaRow label="Decline note" value={receipt.declineNote || '—'} />
          </FieldSet>
        </Panel>
      )}
      {receipt.voidReason && <Callout tone="danger" icon="ban" title="Receipt voided">{receipt.voidReason}</Callout>}
    </DetailPage>
  )
}

/* ------------------------------------------------------------------ */
/*  Detail: waybill                                                    */
/* ------------------------------------------------------------------ */
function WaybillDetail({ doc, crumbs, onBack, actions }) {
  const { showToast } = useStore()
  const [w, setW] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    cashierApi
      .getWaybill(doc.sourceId)
      .then((res) => !cancelled && setW(res?.data || null))
      .catch((e) => !cancelled && showToast('Could not load waybill', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [doc.sourceId, showToast])

  if (!w) {
    return (
      <DetailPage crumbs={crumbs} title={`Waybill ${doc.ref}`} icon="truck" onBack={onBack} loading={loading} actions={actions}>
        <Panel title="Details">
          <div style={{ color: 'var(--text-muted)', padding: 12 }}>{loading ? 'Loading…' : 'This waybill could not be loaded.'}</div>
        </Panel>
      </DetailPage>
    )
  }

  const delivery = String(w.releaseMethod || '').toUpperCase() === 'DELIVERY'
  return (
    <DetailPage
      crumbs={crumbs}
      title={`Waybill ${w.ref}`}
      icon="truck"
      description={`${w.customerName || '—'} · released ${w.releaseDate ? fmtDate(w.releaseDate) : '—'}`}
      onBack={onBack}
      actions={actions}
      aside={
        <Panel title="Summary">
          <MetaRow label="Status" value={<Badge tone={w.status === 'CANCELLED' ? 'danger' : 'success'}>{pretty(w.status) || '—'}</Badge>} />
          <MetaRow label="Against" value={w.invoiceNumber || w.saleRef || '—'} mono />
          <MetaRow label="Release method" value={pretty(w.releaseMethod) || '—'} />
          <MetaRow label="Lines" value={String((w.lines || []).length)} mono />
        </Panel>
      }
    >
      <Panel title="Release">
        <FieldSet columns={2}>
          <MetaRow label="Waybill" value={w.ref} mono />
          <MetaRow label="Sale" value={w.sale ? `${w.sale.code} · ${w.sale.name}` : w.saleRef || '—'} />
          <MetaRow label="Invoice" value={w.invoiceNumber || '—'} mono />
          <MetaRow label="Customer" value={w.customerName || '—'} />
          <MetaRow label="Location" value={w.location?.name || '—'} />
          <MetaRow label="Issued by" value={w.issuedBy?.name || '—'} />
          <MetaRow label="Release date" value={w.releaseDate ? fmtDate(w.releaseDate) : '—'} />
          {delivery ? (
            <>
              <MetaRow label="Driver" value={w.driverName || w.driver?.name || '—'} />
              <MetaRow label="Vehicle" value={w.vehicleNumber || '—'} mono />
              <MetaRow label="Delivery address" value={w.deliveryAddress || '—'} />
            </>
          ) : (
            <MetaRow label="Collected by" value={w.collectedBy || '—'} />
          )}
          <MetaRow label="Received by" value={w.receivedBy || '—'} />
          <MetaRow label="Received at" value={w.receivedAt ? fmtDateTime(w.receivedAt) : '—'} />
          <MetaRow label="Acknowledgement" value={w.acknowledgementNote || '—'} />
        </FieldSet>
      </Panel>
      <Panel title="Items released">
        <LinesTable
          heads={['Product', 'Code', 'Quantity', 'Unit', 'Released from', 'Still outstanding']}
          rows={(w.lines || []).map((l) => [
            l.product || l.stockItem?.name || '—',
            l.stockItem?.code || '—',
            fmt(l.quantity || 0),
            l.unit || '—',
            l.from?.name || '—',
            fmt(l.stillOutstanding || 0),
          ])}
        />
      </Panel>
      {w.cancelledReason && <Callout tone="danger" icon="ban" title="Waybill cancelled">{w.cancelledReason}</Callout>}
    </DetailPage>
  )
}

/* ------------------------------------------------------------------ */
/*  Detail: pro-forma                                                  */
/* ------------------------------------------------------------------ */
function ProformaDetail({ doc, crumbs, onBack, actions }) {
  const { showToast } = useStore()
  const [p, setP] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    cashierApi
      .getProformasQuotation(doc.sourceId)
      .then((res) => !cancelled && setP(res?.data || null))
      .catch((e) => !cancelled && showToast('Could not load pro-forma', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [doc.sourceId, showToast])

  if (!p) {
    return (
      <DetailPage crumbs={crumbs} title={`Pro-forma ${doc.ref}`} icon="file-text" onBack={onBack} loading={loading} actions={actions}>
        <Panel title="Details">
          <div style={{ color: 'var(--text-muted)', padding: 12 }}>{loading ? 'Loading…' : 'This pro-forma could not be loaded.'}</div>
        </Panel>
      </DetailPage>
    )
  }

  const t = p.totals || {}
  return (
    <DetailPage
      crumbs={crumbs}
      title={`${p.ref} — ${p.customerName || p.customer?.name || '—'}`}
      icon="file-text"
      description={`Issued ${fmtDate(p.issueDate)} · Valid until ${fmtDate(p.validUntil)}`}
      onBack={onBack}
      actions={actions}
      aside={
        <Panel title="Status & totals">
          <MetaRow label="Status" value={<Badge tone="info">{pretty(p.status) || '—'}</Badge>} />
          <MetaRow label="Customer type" value={pretty(p.customerType) || '—'} />
          <MetaRow label="Price basis" value={pretty(p.priceBasis) || '—'} />
          <MetaRow label="Subtotal" value={money(t.gross || 0)} mono />
          <MetaRow label="Discount" value={t.discount > 0 ? `− ${money(t.discount)}` : '—'} mono />
          <MetaRow label="Net" value={money(t.net || 0)} mono />
          <MetaRow label={t.vatEnabled ? `VAT (${((t.vatRate || 0) * 100).toFixed(1)}%)` : 'VAT'} value={t.vatEnabled ? money(t.vat || 0) : 'Not applied'} mono />
          <MetaRow label="Total" value={money(t.total || 0)} mono />
          {p.convertedSale && <MetaRow label="Converted to" value={`${p.convertedSale.code} · ${p.convertedSale.name}`} />}
        </Panel>
      }
    >
      <Panel title="Customer">
        <FieldSet columns={2}>
          <MetaRow label="Customer" value={p.customerName || p.customer?.name || '—'} />
          <MetaRow label="Customer code" value={p.customer?.code || '—'} mono />
          <MetaRow label="Prepared by" value={p.preparedBy?.name || '—'} />
          <MetaRow label="Prepared by email" value={p.preparedBy?.email || '—'} />
          <MetaRow label="Location" value={p.location?.name || '—'} />
        </FieldSet>
      </Panel>
      {p.prospect && (
        <Panel title="Prospect">
          <FieldSet columns={2}>
            <MetaRow label="Name" value={p.prospect.name || '—'} />
            <MetaRow label="Contact" value={p.prospect.contact || '—'} />
            <MetaRow label="Email" value={p.prospect.email || '—'} />
            <MetaRow label="Address" value={p.prospect.address || '—'} />
          </FieldSet>
        </Panel>
      )}
      <Panel title="Terms">
        <FieldSet columns={2}>
          <MetaRow label="Payment terms" value={p.paymentTerms || '—'} />
          <MetaRow label="Delivery terms" value={p.deliveryTerms || '—'} />
          <MetaRow label="Issue date" value={fmtDate(p.issueDate)} />
          <MetaRow label="Valid until" value={fmtDate(p.validUntil)} />
          <MetaRow label="Note" value={p.note || '—'} />
        </FieldSet>
      </Panel>
      <Panel title="Line items">
        <LinesTable
          heads={['#', 'Product', 'Qty', 'Unit', 'Unit price', 'Discount', 'Net', 'VAT', 'Total', '']}
          rows={(p.lines || []).map((l) => [
            l.lineNo,
            `${l.name || l.stockItem?.name || '—'}${l.stockItem?.code ? ` (${l.stockItem.code})` : ''}`,
            fmt(l.quantity || 0),
            l.unit || '—',
            money(l.unitPrice || 0),
            l.lineDiscount ? `− ${money(l.lineDiscount)}` : '—',
            money(l.lineNet || 0),
            money(l.vatAmount || 0),
            money(l.lineTotal || 0),
            l.availabilityWarning ? <Badge tone="warning">Low stock</Badge> : '',
          ])}
        />
      </Panel>
      {p.declineReason && <Callout tone="danger" icon="circle-alert" title="Decline reason">{p.declineReason}</Callout>}
      {p.convertedSale && (
        <Callout tone="success" icon="check-check" title="Converted to sale">
          Converted into {p.convertedSale.code} · {p.convertedSale.name}.
        </Callout>
      )}
    </DetailPage>
  )
}

/* ------------------------------------------------------------------ */
/*  Detail: sale (sale receipts)                                       */
/* ------------------------------------------------------------------ */
function SaleDetail({ doc, crumbs, onBack, actions, onNavigate }) {
  const { showToast } = useStore()
  const [sale, setSale] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    cashierApi
      .getSale(doc.sourceId)
      .then((res) => !cancelled && setSale(res?.data || null))
      .catch((e) => !cancelled && showToast('Could not load sale', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [doc.sourceId, showToast])

  if (!sale) {
    return (
      <DetailPage crumbs={crumbs} title={`Sale receipt ${doc.ref}`} icon="receipt" onBack={onBack} loading={loading} actions={actions}>
        <Panel title="Details">
          <div style={{ color: 'var(--text-muted)', padding: 12 }}>{loading ? 'Loading…' : 'This sale could not be loaded.'}</div>
        </Panel>
      </DetailPage>
    )
  }

  const t = sale.totals || {}
  const c = sale.customer || {}
  const status = String(sale.status || '').toUpperCase()
  const inv = sale.invoice

  const invoiceButton = inv?.id && (
    <Button
      variant="secondary"
      iconLeft="file-text"
      onClick={() =>
        onNavigate?.({
          id: 'invoicedetails',
          view: 'invoicedetails',
          label: 'Invoice Details',
          params: { invoiceId: inv.id },
        })
      }
    >
      View invoice
    </Button>
  )

  return (
    <DetailPage
      crumbs={crumbs}
      title={`${sale.ref} — ${sale.customerName || c.customer?.name || '—'}`}
      icon="receipt"
      description={`Sold ${sale.saleDate ? fmtDate(sale.saleDate) : '—'}${sale.completedAt ? ` · Completed ${fmtDate(sale.completedAt)}` : ''}`}
      onBack={onBack}
      actions={<>{actions}{invoiceButton}</>}
      aside={
        <Panel title="Status & totals">
          <MetaRow
            label="Status"
            value={
              <Badge tone={status === 'COMPLETED' ? 'success' : status.startsWith('VOID') ? 'danger' : 'warning'}>
                {pretty(sale.status)}
              </Badge>
            }
          />
          <MetaRow label="Gross" value={money(t.gross || 0)} mono />
          <MetaRow label="Line discounts" value={t.lineDiscounts > 0 ? `− ${money(t.lineDiscounts)}` : '—'} mono />
          <MetaRow label="Instant discount" value={t.instantDiscount > 0 ? `− ${money(t.instantDiscount)}` : '—'} mono />
          <MetaRow label="Net" value={money(t.net || 0)} mono />
          <MetaRow
            label={t.vatEnabled ? `VAT (${((t.vatRate || 0) * 100).toFixed(1)}%)` : 'VAT'}
            value={t.vatEnabled ? money(t.vat || 0) : 'Not applied'}
            mono
          />
          <MetaRow label="Total" value={money(t.total || 0)} mono />
          <MetaRow label="Paid now" value={money(sale.paidNow || 0)} mono />
          <MetaRow label="On account" value={money(sale.onAccount || 0)} mono />
          {sale.cashTendered > 0 && <MetaRow label="Cash tendered" value={money(sale.cashTendered)} mono />}
          {sale.changeGiven > 0 && <MetaRow label="Change given" value={money(sale.changeGiven)} mono />}
          <MetaRow label="Invoice" value={sale.invoiceNumber || inv?.code || '—'} mono />
          {sale.voidableUntil && <MetaRow label="Voidable until" value={fmtDateTime(sale.voidableUntil)} />}
        </Panel>
      }
    >
      <Panel title="Sale">
        <FieldSet columns={2}>
          <MetaRow label="Reference" value={sale.ref || '—'} mono />
          <MetaRow label="Version" value={String(sale.version ?? '—')} mono />
          <MetaRow label="Channel" value={pretty(sale.channel) || '—'} />
          <MetaRow label="Showroom" value={sale.location?.name || '—'} />
          <MetaRow label="Till" value={sale.till?.name || sale.till?.code || '—'} />
          <MetaRow label="Cashier" value={sale.cashier?.name || '—'} />
          <MetaRow label="Supply status" value={pretty(sale.supplyStatus) || '—'} />
          <MetaRow label="Price basis" value={pretty(sale.priceBasis) || '—'} />
          <MetaRow label="Started" value={sale.startedAt ? fmtDateTime(sale.startedAt) : '—'} />
          <MetaRow label="Allowed payment methods" value={(sale.allowedMethods || []).map(pretty).join(', ') || '—'} />
        </FieldSet>
      </Panel>
      <Panel title="Customer">
        <FieldSet columns={2}>
          <MetaRow label="Customer" value={sale.customerName || c.customer?.name || '—'} />
          <MetaRow label="Code" value={c.customer?.code || '—'} mono />
          <MetaRow label="Type" value={pretty(c.type) || '—'} />
          <MetaRow label="Category" value={pretty(c.category) || '—'} />
          <MetaRow label="Correspondent" value={(sale.correspondent || c.correspondent)?.name || '—'} />
          <MetaRow label="Credit limit" value={money(c.creditLimit || 0)} mono />
          <MetaRow label="Credit available" value={money(c.creditAvailable || 0)} mono />
          <MetaRow label="Outstanding" value={money(c.outstanding || 0)} mono />
          <MetaRow label="Wallet" value={money(c.walletBalance || 0)} mono />
          <MetaRow label="Deposit" value={money(c.depositBalance || 0)} mono />
        </FieldSet>
        {c.overLimit && <Callout tone="warning" icon="circle-alert" title="Customer is over their credit limit" />}
      </Panel>
      <Panel title="Line items">
        <LinesTable
          heads={['#', 'Product', 'Qty', 'Unit', 'Unit price', 'Discount', 'Net', 'VAT', 'Total', 'Supplied']}
          rows={(sale.lines || []).map((l) => [
            l.lineNo,
            `${l.name || l.stockItem?.name || '—'}${l.code ? ` (${l.code})` : ''}`,
            fmt(l.quantity || 0),
            l.unit || '—',
            money(l.unitPrice || 0),
            l.lineDiscount ? `− ${money(l.lineDiscount)}` : '—',
            money(l.lineNet || 0),
            money(l.vatAmount || 0),
            money(l.lineTotal || 0),
            `${fmt(l.supplied || 0)}${l.outstanding ? ` (${fmt(l.outstanding)} due)` : ''}`,
          ])}
        />
      </Panel>
      <Panel title="Payments">
        <LinesTable
          heads={['Method', 'Amount', 'Receipt', 'Confirmation', 'Reference']}
          rows={(sale.payments || []).map((x) => [
            x.methodLabel || pretty(x.method),
            money(x.amount || 0),
            x.receiptRef || x.receipt?.code || '—',
            pretty(x.confirmationStatus) || '—',
            x.terminalRef || x.payerReference || '—',
          ])}
        />
        {sale.onAccount > 0 && (
          <div style={{ marginTop: 10, font: 'var(--type-caption)', color: 'var(--text-muted)' }}>
            {money(sale.onAccount)} was put on the customer's account.
          </div>
        )}
      </Panel>
      {sale.instantDiscount && (
        <Panel title="Instant discount">
          <FieldSet columns={2}>
            <MetaRow label="Reference" value={sale.instantDiscount.ref} mono />
            <MetaRow label="Amount" value={money(sale.instantDiscount.amount || 0)} mono />
            <MetaRow label="Share of base" value={`${((sale.instantDiscount.pctOfBase || 0) * 100).toFixed(1)}%`} />
            <MetaRow label="Status" value={pretty(sale.instantDiscount.status)} />
            <MetaRow label="Reason" value={sale.instantDiscount.reason || '—'} />
          </FieldSet>
        </Panel>
      )}
      {sale.creditOverrideReason && (
        <Callout tone="warning" icon="circle-alert" title="Credit limit overridden">
          {sale.creditOverrideReason}
          {sale.creditOverrideBy?.name ? ` — ${sale.creditOverrideBy.name}` : ''}
        </Callout>
      )}
      {(sale.voidedAt || status.startsWith('VOID')) && (
        <Callout tone="danger" icon="ban" title="Sale voided">
          {sale.voidReason || 'No reason recorded.'}
          {sale.voidedBy?.name ? ` — ${sale.voidedBy.name}` : ''}
          {sale.voidedAt ? ` · ${fmtDate(sale.voidedAt)}` : ''}
        </Callout>
      )}
    </DetailPage>
  )
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
export default function TransactionReceipts({ leaf, moduleLabel, parentLabel, onNavigate }) {
  const { showToast, factories } = useStore()
  const crumbs = [moduleLabel, parentLabel, leaf?.label].filter(Boolean)

  const [tab, setTab] = useState('all')
  const [filterConfig, setFilterConfig] = useState(null)
  const [filters, setFilters] = useState({})
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [reprintDoc, setReprintDoc] = useState(null)
  const [reprintReason, setReprintReason] = useState('')
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showrooms, setShowrooms] = useState([])
  const [open, setOpen] = useState(null)
  const [busy, setBusy] = useState(false)

// inside TransactionReceipts component
const downloadPdf = async (url, filename = "document.pdf") => {
  if (!url) {
    showToast("No PDF available", "This document has no PDF link.", true);
    return;
  }

  try {
    const blob = await documentsApi.downloadPdf(url);
    const objectUrl = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  } catch (err) {
    console.error(err);
    showToast("Could not download PDF", err.message || "Unknown error", true);
  }
};
  useEffect(() => {
    documentsApi
      .listDocumentFilters()
      .then((res) => setFilterConfig(res?.data || null))
      .catch((e) => showToast('Could not load filters', e.message, true))
    showroomApi
      .listShowrooms({ status: ['ACTIVE'] })
      .then((r) => setShowrooms(r?.data?.items || []))
      .catch(() => {})
  }, [showToast])

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(0)
    }, 350)
    return () => clearTimeout(t)
  }, [search])

  const setFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }))
    setPage(0)
  }

  const field = (key) => filterConfig?.fields?.find((f) => f.key === key)

  const fetchCustomers = useCallback(async ({ q }) => {
    const res = await customerApi.listCustomers({ page: 0, size: 20, q: q || undefined })
    return res?.data?.items || []
  }, [])

  const fetchMembers = useCallback(async ({ q }) => {
    const res = await tenantApi.getTenantMemberList({ page: 0, size: 20, q: q || undefined })
    return (res?.data?.items || []).map((m) => ({ id: m.userId, name: m.displayName, code: m.role?.name }))
  }, [])

  const fetchPlaces = useCallback(
    async ({ q }) =>
      [
        ...factories.map((f) => ({ id: f.id, name: f.name, label: `Factory · ${f.name}` })),
        ...showrooms.map((s) => ({ id: s.id, name: s.name, label: `Showroom · ${s.name}` })),
      ].filter((p) => p.name.toLowerCase().includes((q || '').toLowerCase())),
    [factories, showrooms]
  )

  useEffect(() => {
    if (open) return
    let cancelled = false
    setLoading(true)
    const q = { page, size: PAGE_SIZE }
    if (tab !== 'all') q.type = tab
    if (debouncedSearch) q.q = debouncedSearch
    Object.entries(filters).forEach(([k, v]) => {
      if (v == null || v === '') return
      q[k] = typeof v === 'object' ? v.id : v
    })
    documentsApi
      .listDocuments(q)
      .then((res) => !cancelled && setData(res?.data || null))
      .catch((e) => !cancelled && showToast('Could not load documents', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [tab, filters, page, debouncedSearch, open, showToast])

  const rows = data?.items || []
  const totalItems = data?.totalItems || 0
  const totalPages = data?.totalPages || 1

  function reprint(doc) {
    setReprintDoc(doc)
    setReprintReason('')
  }

  async function confirmReprint() {
    const doc = reprintDoc
    if (!doc || !reprintReason.trim() || busy) return
    setBusy(true)
    try {
      const res = await documentsApi.recordReprint(doc.ref, reprintReason.trim())
      setReprintDoc(null)
      downloadPdf(res?.data?.pdfUrl || doc.pdfUrl, `${doc.ref}.pdf`)
      showToast('Reprint recorded', `${doc.ref} has now been reprinted ${res?.data?.reprintCount ?? ''} time(s).`)
      setData((d) =>
        d && {
          ...d,
          items: d.items.map((r) =>
            r.id === doc.id ? { ...r, reprintCount: res?.data?.reprintCount ?? r.reprintCount + 1 } : r
          ),
        }
      )
      setOpen((o) =>
        o && o.id === doc.id ? { ...o, reprintCount: res?.data?.reprintCount ?? o.reprintCount + 1 } : o
      )
    } catch (e) {
      showToast('Could not record reprint', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  const reprintDialog = (
    <Dialog
      open={!!reprintDoc}
      title={reprintDoc ? `Reprint ${reprintDoc.ref}?` : 'Reprint'}
      onClose={() => { if (!busy) setReprintDoc(null) }}
      footer={
        <>
          <Button variant="secondary" onClick={() => setReprintDoc(null)} disabled={busy}>Cancel</Button>
          <Button iconLeft="printer" onClick={confirmReprint} disabled={!reprintReason.trim() || busy}>
            {busy ? 'Recording…' : 'Reprint'}
          </Button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ color: 'var(--text-muted)', font: 'var(--type-body)' }}>
          The reprint is recorded against the document, and the copy is marked as a duplicate.
        </div>
        <Input
          label="Reason *"
          autoFocus
          value={reprintReason}
          onChange={(e) => setReprintReason(val(e))}
          onKeyDown={(e) => e.key === 'Enter' && confirmReprint()}
          placeholder="Why is a duplicate needed?"
        />
      </div>
    </Dialog>
  )

  function view(doc) {
    if (doc.docType === 'INVOICE') {
      return onNavigate
        ? onNavigate({ id: 'invoicedetails', view: 'invoicedetails', label: 'Invoice Details', params: { invoiceId: doc.sourceId } })
        : showToast('Navigation unavailable', 'This page was not given an onNavigate handler.', true)
    }
    if (doc.docType === 'CREDIT_NOTE') return
    setOpen(doc)
  }

  const stats = useMemo(
    () => [
      { label: 'Documents on file', value: String(totalItems) },
      { label: 'Value on this page', value: moneyShort(rows.reduce((n, d) => n + Number(d.valueAmount || 0), 0)) },
      {
        label: 'Reprinted on this page',
        value: String(rows.filter((d) => d.reprintCount > 0).length),
        hint: `${rows.reduce((n, d) => n + (d.reprintCount || 0), 0)} reprints`,
      },
      { label: 'Locations on this page', value: String(new Set(rows.map((d) => d.location?.id)).size) },
    ],
    [rows, totalItems]
  )

  if (open) {
    const actions = (
      <>
        <Button variant="secondary" iconLeft="download" onClick={() => downloadPdf(open.pdfUrl, `${open.ref}.pdf`)}>Download PDF</Button>
        <Button variant="secondary" iconLeft="printer" disabled={busy} onClick={() => reprint(open)}>Reprint</Button>
      </>
    )
    const props = { doc: open, crumbs: [...crumbs, open.ref], onBack: () => setOpen(null), actions }
    const Detail =
      open.docType === 'WAYBILL' ? WaybillDetail
      : open.docType === 'PRO_FORMA' ? ProformaDetail
      : open.docType === 'SALE_RECEIPT' ? SaleDetail
      : ReceiptDetail
    return (
      <>
        <Detail {...props} onNavigate={onNavigate} />
        {reprintDialog}
      </>
    )
  }

  const columns = [
    { key: 'ref', label: 'Document no.', width: 145, mono: true },
    { key: 'docType', label: 'Type', width: 140, render: (d) => <Badge tone={TYPE_TONE[d.docType] || 'neutral'}>{pretty(d.docType)}</Badge> },
    { key: 'issuedAt', label: 'Issued', width: 150, render: (d) => (d.issuedAt ? fmtDateTime(d.issuedAt) : '—') },
    { key: 'partyName', label: 'Customer / party', width: 240, render: (d) => d.partyName || d.partyCustomer?.name || '—' },
    { key: 'location', label: 'Issued at', width: 190, render: (d) => d.location?.name || '—' },
    { key: 'sourceModule', label: 'Module', width: 130, render: (d) => pretty(d.sourceModule) || '—' },
    { key: 'issuedBy', label: 'Issued by', width: 160, render: (d) => d.issuedBy?.name || '—' },
    { key: 'status', label: 'Status', width: 110, render: (d) => <Badge tone={d.status === 'VOIDED' ? 'danger' : 'success'}>{pretty(d.status)}</Badge> },
    { key: 'valueAmount', label: 'Value', width: 160, align: 'right', mono: true, render: (d) => money(d.valueAmount || 0) },
    {
      key: 'reprintCount', label: 'Reprints', width: 110, align: 'right', mono: true,
      render: (d) => (d.reprintCount ? <span style={{ color: 'var(--warning)' }}>{d.reprintCount}</span> : '—'),
    },
    {
      key: 'action', label: 'Action', width: 270, sortable: false,
      render: (d) => (
        <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
          <Button size="sm" variant="secondary" iconLeft="eye" disabled={d.docType === 'CREDIT_NOTE'} onClick={() => view(d)}>View</Button>
          <Button size="sm" variant="secondary" iconLeft="download" onClick={() => downloadPdf(d.pdfUrl, `${d.ref}.pdf`)}>PDF</Button>
          <Button size="sm" variant="secondary" iconLeft="printer" disabled={busy} onClick={() => reprint(d)}>Reprint</Button>
        </div>
      ),
    },
  ]

  const statusField = field('status')
  const reprintedField = field('reprinted')

  const filterRow = (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
      <SearchableSelect label="Customer" value={filters.partyCustomerId || null} onChange={(v) => setFilter('partyCustomerId', v)} fetcher={fetchCustomers} placeholder="All customers" width={220} />
      <SearchableSelect label="Issued at" value={filters.locationId || null} onChange={(v) => setFilter('locationId', v)} fetcher={fetchPlaces} getOptionLabel={(o) => o.label || o.name} placeholder="All locations" width={220} />
      <SearchableSelect label="Issued by" value={filters.issuedBy || null} onChange={(v) => setFilter('issuedBy', v)} fetcher={fetchMembers} placeholder="Anyone" width={200} />
      {statusField && (
        <Select label={statusField.label} options={[{ value: '', label: 'All' }, ...statusField.options]} value={filters.status || ''} onChange={(v) => setFilter('status', val(v))} style={{ width: 140 }} />
      )}
      {reprintedField && (
        <Select label="Reprinted" options={[{ value: '', label: 'All' }, { value: 'true', label: 'Reprinted' }, { value: 'false', label: 'Never reprinted' }]} value={filters.reprinted || ''} onChange={(v) => setFilter('reprinted', val(v))} style={{ width: 160 }} />
      )}
      <Input label="From" type="date" value={filters.from || ''} onChange={(e) => setFilter('from', val(e))} style={{ width: 150 }} />
      <Input label="To" type="date" value={filters.to || ''} onChange={(e) => setFilter('to', val(e))} style={{ width: 150 }} />
      <Button variant="ghost" onClick={() => { setFilters({}); setSearch(''); setPage(0) }}>Clear</Button>
    </div>
  )

  return (
    <>
      {(loading || busy) && <Loader overlay label={busy ? 'Recording reprint…' : 'Loading documents…'} />}
      <RegisterShell
        wide
        crumbs={[moduleLabel, parentLabel]}
        title={leaf?.label || 'Transaction Receipts'}
        icon={leaf?.icon}
        description="Reference store for every invoice, waybill, receipt and pro-forma the system has issued. Retrieve, review and reprint any transaction document when a duplicate is needed."
        exportLabel="Export index"
        tabs={TABS}
        tab={tab}
        onTabChange={(t) => { setTab(t); setPage(0) }}
        searchPlaceholder="Search by document number, customer or issuer…"
        search={search}
        onSearch={setSearch}
        filters={filterRow}
        stats={stats}
        columns={columns}
        rows={rows}
        pagination={{
          page,
          pageCount: totalPages,
          pageSize: PAGE_SIZE,
          total: totalItems,
          onPage: setPage,
        }}
        onRowClick={view}
        emptyTitle="No documents match this filter"
        emptyDescription="Change the document type or filters to find what you are looking for."
        footnote="Reprints are counted against each document so duplicates can be traced. A reprinted document carries the same reference as the original and is marked as a duplicate copy."
      />
      {reprintDialog}
    </>
  )
}