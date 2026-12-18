// ReturnReports.jsx — Others › Return Reports (PRD 5.7.15)
// Every returned line across showrooms (GET /showroom/returns), with totals and
// a by-reason breakdown. Click a line to see the whole return and its wallet
// effect, and reverse it while the credit is unspent.
import { useCallback, useEffect, useState } from 'react'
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
import { useStore } from '../store.jsx'
import { fmt, fmtDate, fmtDateTime, money, moneyShort } from '../utils.js'
import ShowroomApi from '../../api/ShowroomApi.ts'
import {
  PAGE_SIZE, usePagedList, searchShowrooms, searchCustomers, searchStockItems, customerLabel,
  sentence, FORBIDDEN_EMPTY,
} from '../listing.js'

const showroomApi = new ShowroomApi()
const fetchReturns = (q) => showroomApi.listCustomerReturns(q)

// Values from GET /showroom/returns/filters.
const REASONS = [
  'DAMAGED_IN_TRANSIT', 'EXPIRED_OR_NEAR_EXPIRY', 'WRONG_ITEM_SUPPLIED', 'PRODUCT_DEFECT',
  'UNSOLD_AGREED_RETURN', 'CUSTOMER_DISSATISFACTION',
].map((v) => ({ value: v, label: sentence(v) }))
const CONDITIONS = [
  { value: '', label: 'Any condition' },
  { value: 'RESALEABLE', label: 'Resaleable' },
  { value: 'QUARANTINE', label: 'Quarantine' },
  { value: 'DAMAGED_WRITE_OFF', label: 'Damaged / write-off' },
]
const CONDITION_TONE = { RESALEABLE: 'success', QUARANTINE: 'warning', DAMAGED_WRITE_OFF: 'danger' }
const TYPES = [
  { value: '', label: 'All' },
  { value: 'DEALER', label: 'Dealer' },
  { value: 'NON_DEALER', label: 'Non-dealer' },
]
const STATUSES = [
  { value: '', label: 'All' },
  { value: 'POSTED', label: 'Posted' },
  { value: 'REVERSED', label: 'Reversed' },
]
const val = (e) => (e?.target ? e.target.value : e)

function ReturnDetail({ id, onClose, onChanged }) {
  const { showToast } = useStore()
  const [ret, setRet] = useState(null)
  const [reversing, setReversing] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    showroomApi.getShowroomReturn(id)
      .then((res) => { if (!cancelled) setRet(res?.data || null) })
      .catch((e) => {
        if (cancelled) return
        showToast('Could not load return', e.message, true)
        onClose()
      })
    return () => { cancelled = true }
  }, [id, showToast, onClose])

  async function reverse() {
    setBusy(true)
    try {
      const res = await showroomApi.reverseShowroomReturn(id, reason.trim())
      setRet(res?.data || ret)
      setReversing(false)
      showToast('Return reversed', `${ret.ref}: the credit was taken back and the goods removed from stock.`)
      onChanged()
    } catch (e) {
      showToast('Could not reverse the return', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  const posted = ret?.status === 'POSTED'

  return (
    <Dialog
      open
      width={820}
      title={ret ? `Return ${ret.ref}` : 'Return'}
      description={ret ? `${ret.customer?.name || '—'}${ret.customer?.code ? ` · ${ret.customer.code}` : ''} · ${ret.location?.name || '—'}` : ''}
      onClose={() => !busy && onClose()}
      footer={
        reversing ? (
          <>
            <Button variant="secondary" onClick={() => setReversing(false)} disabled={busy}>Back</Button>
            <Button onClick={reverse} disabled={busy || !reason.trim()}>{busy ? 'Reversing…' : 'Reverse return'}</Button>
          </>
        ) : (
          <>
            {posted && <Button variant="secondary" iconLeft="undo-2" onClick={() => setReversing(true)}>Reverse</Button>}
            <Button variant="secondary" onClick={onClose}>Close</Button>
          </>
        )
      }
    >
      {!ret ? (
        <Loader label="Loading…" />
      ) : reversing ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Callout tone="warning" title="This undoes the return">
            {money(ret.walletCredit)} is taken back off the customer's wallet and the goods are removed from stock again. It only works while the credit is unspent and the goods are still in the showroom.
          </Callout>
          <Input label="Reason *" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this return being reversed?" />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 24px' }}>
            <MetaRow label="Status" value={<Badge tone={posted ? 'success' : 'neutral'}>{sentence(ret.status)}</Badge>} />
            <MetaRow label="Return date" value={ret.returnDate ? fmtDate(ret.returnDate) : '—'} />
            <MetaRow label="Type" value={ret.returnType === 'DEALER' ? 'Dealer return' : 'Non-dealer return'} />
            <MetaRow label="Original sale" value={ret.originalDocumentRef || '—'} mono />
            <MetaRow label="Total value" value={money(ret.totalValue)} mono />
            <MetaRow label="Written off" value={money(ret.writeOffValue)} mono />
            <MetaRow label="Wallet before" value={money(ret.walletBalanceBefore)} mono />
            <MetaRow label="Credited" value={money(ret.walletCredit)} mono />
            <MetaRow label="Wallet after" value={money(ret.walletBalanceAfter)} mono />
            <MetaRow label="Processed by" value={`${ret.processedBy?.name || '—'} · ${ret.createdAt ? fmtDateTime(ret.createdAt) : ''}`} />
            {ret.customer?.temporary && <MetaRow label="Wallet" value="Temporary wallet (walk-in customer)" />}
            {ret.reversedAt && <MetaRow label="Reversed" value={`${fmtDateTime(ret.reversedAt)} — ${ret.reversedReason || ''}`} />}
          </div>
          {ret.note && <Callout tone="info" title="Note">{ret.note}</Callout>}
          <Panel title="Lines" padding={0}>
            <ReportTable
              columns={[
                { key: 'item', label: 'Product', width: 220, render: (l) => `${l.stockItem?.name || '—'}${l.stockItem?.code ? ` · ${l.stockItem.code}` : ''}` },
                { key: 'quantity', label: 'Qty', width: 80, align: 'right', mono: true, render: (l) => `${fmt(l.quantity)}${l.unit ? ` ${l.unit}` : ''}` },
                { key: 'unitPrice', label: 'Unit price', width: 110, align: 'right', mono: true, render: (l) => money(l.unitPrice) },
                { key: 'lineValue', label: 'Value', width: 110, align: 'right', mono: true, render: (l) => money(l.lineValue) },
                { key: 'reason', label: 'Reason', width: 170, render: (l) => sentence(l.reason) },
                { key: 'condition', label: 'Condition', width: 140, render: (l) => <Badge tone={CONDITION_TONE[l.condition] || 'neutral'}>{sentence(l.condition)}</Badge> },
                { key: 'into', label: 'Put into', width: 150, render: (l) => l.intoLocation?.name || '—' },
              ]}
              rows={ret.lines || []}
              rowKey={(l) => l.lineNo}
              stickyHeader={false}
              style={{ border: 'none', borderRadius: 0 }}
            />
          </Panel>
        </div>
      )}
    </Dialog>
  )
}

export default function ReturnReports({ leaf, moduleLabel, parentLabel }) {
  const [showroom, setShowroom] = useState(null)
  const [customer, setCustomer] = useState(null)
  const [product, setProduct] = useState(null)
  const [reason, setReason] = useState('')
  const [condition, setCondition] = useState('')
  const [returnType, setReturnType] = useState('')
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(0)
  const [openId, setOpenId] = useState(null)
  const closeDetail = useCallback(() => setOpenId(null), [])
  const dateError = from && to && to < from ? 'Must be on or after From' : undefined

  const { data, items, summary: s, loading, forbidden, reload } = usePagedList(
    fetchReturns,
    {
      locationId: showroom?.id, customerId: customer?.id, stockItemId: product?.id, reason, condition, returnType, status,
      from: dateError ? undefined : from, to: dateError ? undefined : to, page, size: PAGE_SIZE,
    },
    'Could not load returns',
  )
  const reset = (fn) => (v) => { setPage(0); fn(v) }
  const byReason = s.byReason || []

  const columns = [
    { key: 'date', label: 'Date', width: 115, render: (r) => (r.date ? fmtDate(r.date) : '—') },
    { key: 'ref', label: 'Reference', width: 100, mono: true },
    { key: 'originalDocumentRef', label: 'Original sale', width: 130, mono: true, render: (r) => r.originalDocumentRef || '—' },
    { key: 'customer', label: 'Returned by', width: 200, render: (r) => `${r.customerName}${r.customerCode ? ` · ${r.customerCode}` : ''}` },
    { key: 'customerType', label: 'Customer type', width: 160, render: (r) => <Badge tone={r.customerType === 'AUTHORISED_DEALER' ? 'brand' : 'neutral'}>{sentence(r.customerType)}</Badge> },
    { key: 'product', label: 'Product returned', width: 220, render: (r) => `${r.productName}${r.productCode ? ` · ${r.productCode}` : ''}` },
    { key: 'quantity', label: 'Qty', width: 80, align: 'right', mono: true, render: (r) => fmt(r.quantity) },
    { key: 'lineValue', label: 'Value credited', width: 140, align: 'right', mono: true, render: (r) => money(r.lineValue) },
    { key: 'reason', label: 'Reason', width: 190, render: (r) => sentence(r.reason) },
    { key: 'condition', label: 'Condition', width: 150, render: (r) => <Badge tone={CONDITION_TONE[r.condition] || 'neutral'}>{sentence(r.condition)}</Badge> },
    { key: 'location', label: 'Showroom', width: 160, render: (r) => r.location?.name || '—' },
    { key: 'creditedTo', label: 'Credited to', width: 140 },
    { key: 'status', label: 'Status', width: 100, render: (r) => <Badge tone={r.status === 'POSTED' ? 'success' : 'neutral'}>{sentence(r.status)}</Badge> },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel].filter(Boolean)}
      title={leaf?.label || 'Return Reports'}
      icon={leaf?.icon || 'undo-2'}
      description="Goods sold and later returned by customers or dealers, with the quantity, reason, condition on return and the original sale each return traces back to. Click a line to see the whole return."
      stats={[
        { label: 'Returns', value: fmt(s.returns ?? 0), hint: `${fmt(s.units ?? 0)} units` },
        { label: 'Value credited', value: moneyShort(s.valueCredited) },
        { label: 'Back in stock', value: moneyShort(s.resaleableValue), hint: `${moneyShort(s.quarantineValue)} in quarantine` },
        { label: 'Written off', value: moneyShort(s.writeOffValue), tone: s.writeOffValue ? 'negative' : undefined },
      ]}
      columns={columns}
      rows={items.map((r) => ({ ...r, id: r.lineId }))}
      tableTitle="Returned lines"
      onRowClick={(r) => setOpenId(r.returnId)}
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <SearchableSelect label="Showroom" value={showroom} onChange={reset(setShowroom)} fetcher={searchShowrooms} getOptionLabel={(l) => l.name || l.code} getOptionValue={(l) => l.id} placeholder="All showrooms" width={180} />
            <SearchableSelect label="Customer" value={customer} onChange={reset(setCustomer)} fetcher={searchCustomers} getOptionLabel={customerLabel} getOptionValue={(c) => c.id} placeholder="All customers" width={200} />
            <SearchableSelect label="Product" value={product} onChange={reset(setProduct)} fetcher={searchStockItems} getOptionLabel={(i) => i.label} getOptionValue={(i) => i.id} placeholder="All products" width={210} />
            <Select label="Reason" options={[{ value: '', label: 'Any reason' }, ...REASONS]} value={reason} onChange={(e) => { setPage(0); setReason(val(e)) }} />
            <Select label="Condition" options={CONDITIONS} value={condition} onChange={(e) => { setPage(0); setCondition(val(e)) }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Input label="From" type="date" value={from} onChange={(e) => { setPage(0); setFrom(e.target.value) }} />
            <Input label="To" type="date" value={to} onChange={(e) => { setPage(0); setTo(e.target.value) }} error={dateError} />
            <Segmented options={TYPES} value={returnType} onChange={reset(setReturnType)} size="sm" />
            <Segmented options={STATUSES} value={status} onChange={reset(setStatus)} size="sm" />
          </div>
        </div>
      }
      {...(forbidden ? FORBIDDEN_EMPTY : { emptyTitle: 'No returns', emptyDescription: 'No goods were returned for these filters.' })}
      footnote="Returns are recorded under Showroom › Returns. Resaleable goods go back into stock, quarantined goods are held aside, and damaged goods are written off."
    >
      {loading && <Loader label="Loading returns…" />}
      {byReason.length > 0 && (
        <Panel title="By reason" padding={0}>
          <ReportTable
            columns={[
              { key: 'reason', label: 'Reason', width: 260, render: (r) => sentence(r.reason) },
              { key: 'lines', label: 'Lines', width: 100, align: 'right', mono: true, render: (r) => fmt(r.lines) },
              { key: 'units', label: 'Units', width: 100, align: 'right', mono: true, render: (r) => fmt(r.units) },
              { key: 'value', label: 'Value', width: 160, align: 'right', mono: true, render: (r) => money(r.value) },
            ]}
            rows={byReason}
            rowKey={(r) => r.reason}
            onRowClick={(r) => { setPage(0); setReason(r.reason) }}
            stickyHeader={false}
            style={{ border: 'none', borderRadius: 0 }}
          />
        </Panel>
      )}
      {openId && <ReturnDetail key={openId} id={openId} onClose={closeDetail} onChanged={reload} />}
    </ReportShell>
  )
}
