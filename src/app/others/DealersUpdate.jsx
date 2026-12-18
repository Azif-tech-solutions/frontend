// DealersUpdate.jsx — Others › Dealers Update (PRD 5.7.14)
// Promote or demote a customer between classifications, now or from a future
// date (POST /customers/{id}/reclassifications), and the reclassification
// history (GET /customers/reclassifications), where a scheduled change can be
// cancelled. The wallet balance is always carried over.
import { useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { Tabs } from '../../ds/components/navigation/Tabs.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import { FormShell } from '../shells/FormShell.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { Panel, FieldSet, MetaRow, Callout } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDate, fmtDateTime, money, moneyShort } from '../utils.js'
import CustomerApi from '../../api/CustomerApi.ts'
import {
  PAGE_SIZE, usePagedList, searchCustomers, customerLabel, sentence, FORBIDDEN_EMPTY,
} from '../listing.js'

const customerApi = new CustomerApi()
const fetchReclassifications = (q) => customerApi.listReclassifications(q)

const TABS = [
  { value: 'reclassify', label: 'Reclassify', icon: 'user-round-cog' },
  { value: 'history', label: 'History', icon: 'history' },
]
const TYPES = [
  { value: 'NO_CREDIT_WALKIN', label: 'No credit / walk-in' },
  { value: 'ORDINARY_CUSTOMER', label: 'Ordinary customer' },
  { value: 'SPECIAL_CUSTOMER', label: 'Special customer' },
  { value: 'AUTHORISED_DEALER', label: 'Authorised dealer' },
]
const TYPE_LABEL = Object.fromEntries(TYPES.map((t) => [t.value, t.label]))
const TYPE_TONE = { AUTHORISED_DEALER: 'brand', SPECIAL_CUSTOMER: 'info', ORDINARY_CUSTOMER: 'neutral', NO_CREDIT_WALKIN: 'neutral' }
// Higher index means greater standing, so a move reads as a promotion or a demotion.
const RANK = { NO_CREDIT_WALKIN: 0, ORDINARY_CUSTOMER: 1, SPECIAL_CUSTOMER: 2, AUTHORISED_DEALER: 3 }
const REASONS = [
  { value: 'SUSTAINED_SALES_PERFORMANCE', label: 'Sustained sales performance' },
  { value: 'MET_PURCHASE_VOLUME', label: 'Met required purchase volume' },
  { value: 'COMPLIANCE_CONCERN', label: 'Compliance concern' },
  { value: 'PAYMENT_ARREARS', label: 'Payment arrears' },
  { value: 'PROLONGED_INACTIVITY', label: 'Prolonged inactivity' },
  { value: 'MANAGEMENT_DECISION', label: 'Management decision' },
]
const REASON_LABEL = Object.fromEntries(REASONS.map((r) => [r.value, r.label]))
const STATUS_TONE = { SCHEDULED: 'warning', APPLIED: 'success', CANCELLED: 'neutral' }
const val = (e) => (e?.target ? e.target.value : e)
const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function ReclassifyTab({ shell, tab, onTabChange }) {
  const { showToast } = useStore()
  const [picked, setPicked] = useState(null)
  const [customer, setCustomer] = useState(null)
  const [categories, setCategories] = useState([])
  const [toType, setToType] = useState('')
  const [reason, setReason] = useState('')
  const [effectiveFrom, setEffectiveFrom] = useState(today())
  const [categoryId, setCategoryId] = useState('')
  const [creditLimit, setCreditLimit] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)

  useEffect(() => {
    let cancelled = false
    customerApi.listDealerCategories()
      .then((res) => { if (!cancelled) setCategories((res?.data || []).filter((c) => c.status === 'ACTIVE')) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  const pickedId = picked?.id
  useEffect(() => {
    if (!pickedId) return
    let cancelled = false
    customerApi.getCustomerDetail(pickedId)
      .then((res) => { if (!cancelled) setCustomer(res?.data || null) })
      .catch((e) => !cancelled && showToast('Could not load customer', e.message, true))
    return () => { cancelled = true }
  }, [pickedId, showToast])

  const current = customer && customer.id === pickedId ? customer : null
  const toDealer = toType === 'AUTHORISED_DEALER'
  const delta = current && toType ? RANK[toType] - RANK[current.type] : 0
  const direction = delta > 0 ? 'Promotion' : delta < 0 ? 'Demotion' : null
  const category = categories.find((c) => c.id === categoryId)
  const dateError = effectiveFrom && effectiveFrom < today() ? 'Cannot be in the past' : undefined
  const canSubmit = current && toType && toType !== current.type && reason && effectiveFrom && !dateError && (!toDealer || categoryId) && !busy

  function pickCategory(id) {
    setCategoryId(id)
    const c = categories.find((x) => x.id === id)
    if (c?.suggestedCreditLimit != null && !creditLimit) setCreditLimit(String(c.suggestedCreditLimit))
  }

  async function submit() {
    if (!canSubmit) {
      if (!current) showToast('Choose a customer first', undefined, true)
      else if (!toType || toType === current.type) showToast('Choose a different classification', undefined, true)
      else if (!reason) showToast('Choose a reason', undefined, true)
      else if (toDealer && !categoryId) showToast('Choose a dealer category', undefined, true)
      return
    }
    setBusy(true)
    try {
      const res = await customerApi.reclassifyCustomer(current.id, {
        toType,
        reason,
        note: note.trim() || undefined,
        effectiveFrom,
        toDealerCategoryId: toDealer ? categoryId : undefined,
        toCreditLimit: creditLimit === '' ? undefined : Number(creditLimit),
      })
      setDone(res?.data || null)
      setPicked(null)
      setCustomer(null)
      setToType(''); setReason(''); setNote(''); setCategoryId(''); setCreditLimit(''); setEffectiveFrom(today())
    } catch (e) {
      showToast('Could not reclassify', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <FormShell
      {...shell}
      loading={busy}
      submitLabel={effectiveFrom > today() ? 'Schedule reclassification' : 'Reclassify now'}
      onSubmit={submit}
      note="The wallet balance is always carried over. A future-dated change can be cancelled from the History tab until it applies."
      aside={
        <>
          <Panel title="Reclassification">
            <MetaRow label="Customer" value={current ? `${current.name} · ${current.code}` : '—'} />
            <MetaRow label="Current" value={current ? <Badge tone={TYPE_TONE[current.type]}>{TYPE_LABEL[current.type]}</Badge> : '—'} />
            <MetaRow label="Proposed" value={toType ? <Badge tone={TYPE_TONE[toType]}>{TYPE_LABEL[toType]}</Badge> : '—'} />
            {direction && <MetaRow label="Direction" value={<Badge tone={delta > 0 ? 'success' : 'warning'}>{direction}</Badge>} />}
            <MetaRow label="Effective" value={effectiveFrom ? (effectiveFrom > today() ? `From ${fmtDate(effectiveFrom)}` : 'Immediately') : '—'} />
          </Panel>
          {current && (
            <Panel title="Account">
              <MetaRow label="Wallet" value={money(current.walletBalance)} mono />
              <MetaRow label="Deposit" value={money(current.depositBalance)} mono />
              <MetaRow label="Credit limit" value={money(current.creditLimit)} mono />
              <MetaRow label="Lifetime value" value={money(current.lifetimeValue)} mono />
              <MetaRow label="Dealer category" value={current.dealerCategory?.name || '—'} />
              <MetaRow label="Standing" value={sentence(current.status)} />
              <MetaRow label="Customer since" value={current.customerSince ? fmtDate(current.customerSince) : '—'} />
            </Panel>
          )}
        </>
      }
    >
      <Tabs tabs={TABS} value={tab} onChange={onTabChange} />
      {done && (
        <Callout tone="success" title={done.status === 'SCHEDULED' ? 'Reclassification scheduled' : 'Customer reclassified'}>
          {done.customerName} moves from {TYPE_LABEL[done.fromType]} to {TYPE_LABEL[done.toType]}
          {done.status === 'SCHEDULED' ? ` on ${fmtDate(done.effectiveFrom)}` : ''}. Wallet balance carried over: {money(done.walletBalanceCarriedOver)}.
        </Callout>
      )}
      <Panel title="Customer" description="Choose the customer or dealer whose classification is changing.">
        <FieldSet columns={2}>
          <SearchableSelect label="Customer *" value={picked} onChange={(v) => { setPicked(v); setDone(null) }} fetcher={searchCustomers} getOptionLabel={customerLabel} getOptionValue={(c) => c.id} placeholder="Search by name, code or phone" />
          <Input label="Current classification" value={current ? TYPE_LABEL[current.type] : ''} onChange={() => {}} disabled />
        </FieldSet>
        {pickedId && !current && <Loader label="Loading customer…" />}
      </Panel>
      <Panel title="New classification">
        <FieldSet columns={2}>
          <Select label="New classification *" options={TYPES.filter((t) => t.value !== current?.type)} value={toType} onChange={(e) => setToType(val(e))} placeholder="Choose…" />
          <Select label="Reason *" options={REASONS} value={reason} onChange={(e) => setReason(val(e))} placeholder="Choose a reason…" />
          <Input label="Effective from *" type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} error={dateError} />
          <Input label="New credit limit (₦)" type="number" value={creditLimit} onChange={(e) => setCreditLimit(e.target.value)} placeholder={current ? String(current.creditLimit ?? 0) : '0.00'} hint="Leave blank to keep the current limit" />
          {toDealer && (
            <Select
              label="Dealer category *"
              options={categories.map((c) => ({ value: c.id, label: `${c.name} · ${c.discountPct}% discount` }))}
              value={categoryId}
              onChange={(e) => pickCategory(val(e))}
              placeholder={categories.length ? 'Choose a category' : 'No active categories'}
            />
          )}
          <Input label="Note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
        </FieldSet>
        {toDealer && category && (
          <Callout tone="info" title={`${category.name} dealers`} style={{ marginTop: 14 }}>
            {category.discountPct}% discount · suggested credit limit {money(category.suggestedCreditLimit)}.
          </Callout>
        )}
        {current && Number(current.walletBalance) > 0 && delta < 0 && (
          <Callout tone="warning" icon="wallet" title="Wallet balance held" style={{ marginTop: 14 }}>
            {current.name} has {money(current.walletBalance)} in their wallet. It is carried over to the new classification.
          </Callout>
        )}
      </Panel>
    </FormShell>
  )
}

function HistoryTab({ shell, tab, onTabChange }) {
  const { showToast } = useStore()
  const [customer, setCustomer] = useState(null)
  const [direction, setDirection] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [cancelling, setCancelling] = useState(null)
  const [busy, setBusy] = useState(false)

  const { data, items, loading, forbidden, reload } = usePagedList(
    fetchReclassifications,
    { customerId: customer?.id, direction, status, page, size: PAGE_SIZE },
    'Could not load reclassifications',
  )

  async function cancel() {
    setBusy(true)
    try {
      await customerApi.cancelReclassification(cancelling.customer?.id, cancelling.id)
      showToast('Reclassification cancelled', cancelling.customerName)
      setCancelling(null)
      reload()
    } catch (e) {
      showToast('Could not cancel', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { key: 'createdAt', label: 'Recorded', width: 150, render: (r) => (r.createdAt ? fmtDateTime(r.createdAt) : '—') },
    { key: 'customer', label: 'Customer', width: 200, render: (r) => `${r.customerName} · ${r.customerCode}` },
    { key: 'from', label: 'From', width: 160, render: (r) => <Badge tone={TYPE_TONE[r.fromType]}>{TYPE_LABEL[r.fromType]}</Badge> },
    { key: 'to', label: 'To', width: 160, render: (r) => <Badge tone={TYPE_TONE[r.toType]}>{TYPE_LABEL[r.toType]}</Badge> },
    { key: 'direction', label: 'Direction', width: 110, render: (r) => sentence(r.direction) },
    { key: 'reason', label: 'Reason', width: 200, render: (r) => REASON_LABEL[r.reason] || sentence(r.reason) },
    { key: 'effectiveFrom', label: 'Effective', width: 120, render: (r) => (r.effectiveFrom ? fmtDate(r.effectiveFrom) : '—') },
    { key: 'credit', label: 'Credit limit', width: 180, align: 'right', mono: true, render: (r) => `${moneyShort(r.fromCreditLimit)} → ${moneyShort(r.toCreditLimit)}` },
    { key: 'category', label: 'Dealer category', width: 140, render: (r) => r.toDealerCategoryName || '—' },
    { key: 'wallet', label: 'Wallet carried', width: 140, align: 'right', mono: true, render: (r) => money(r.walletBalanceCarriedOver) },
    { key: 'authorisedBy', label: 'Authorised by', width: 150, render: (r) => r.authorisedBy?.name || '—' },
    { key: 'status', label: 'Status', width: 120, render: (r) => <Badge tone={STATUS_TONE[r.status] || 'neutral'}>{sentence(r.status)}</Badge> },
  ]

  return (
    <ReportShell
      {...shell}
      tabs={TABS}
      tab={tab}
      onTabChange={onTabChange}
      stats={[{ label: 'Reclassifications', value: fmt(data?.totalItems ?? 0) }]}
      columns={columns}
      rows={items}
      tableTitle="Reclassification history"
      onRowClick={(r) => r.status === 'SCHEDULED' && setCancelling(r)}
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <SearchableSelect label="Customer" value={customer} onChange={(v) => { setPage(0); setCustomer(v) }} fetcher={searchCustomers} getOptionLabel={customerLabel} getOptionValue={(c) => c.id} placeholder="All customers" width={220} />
          <Segmented options={[{ value: '', label: 'Both ways' }, { value: 'PROMOTION', label: 'Promotions' }, { value: 'DEMOTION', label: 'Demotions' }]} value={direction} onChange={(v) => { setPage(0); setDirection(v) }} size="sm" />
          <Segmented options={[{ value: '', label: 'All' }, { value: 'SCHEDULED', label: 'Scheduled' }, { value: 'APPLIED', label: 'Applied' }, { value: 'CANCELLED', label: 'Cancelled' }]} value={status} onChange={(v) => { setPage(0); setStatus(v) }} size="sm" />
        </div>
      }
      {...(forbidden ? FORBIDDEN_EMPTY : { emptyTitle: 'No reclassifications', emptyDescription: 'No customer has been promoted or demoted yet.' })}
      footnote="Click a scheduled reclassification to cancel it before it applies."
    >
      {loading && <Loader label="Loading history…" />}
      <Dialog
        open={!!cancelling}
        title="Cancel this reclassification?"
        description={cancelling ? `${cancelling.customerName} will stay ${TYPE_LABEL[cancelling.fromType]} instead of becoming ${TYPE_LABEL[cancelling.toType]} on ${fmtDate(cancelling.effectiveFrom)}.` : ''}
        onClose={() => !busy && setCancelling(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelling(null)} disabled={busy}>Keep it</Button>
            <Button onClick={cancel} disabled={busy}>{busy ? 'Cancelling…' : 'Cancel reclassification'}</Button>
          </>
        }
      />
    </ReportShell>
  )
}

export default function DealersUpdate({ leaf, moduleLabel, parentLabel }) {
  const [tab, setTab] = useState('reclassify')
  const shell = {
    wide: true,
    crumbs: [moduleLabel, parentLabel].filter(Boolean),
    title: leaf?.label || 'Dealers Update',
    icon: leaf?.icon || 'user-round-cog',
    description: 'Change how a customer or dealer is classified: promote or demote on performance or compliance, now or from a future date.',
  }
  return tab === 'history'
    ? <HistoryTab shell={shell} tab={tab} onTabChange={setTab} />
    : <ReclassifyTab shell={shell} tab={tab} onTabChange={setTab} />
}
