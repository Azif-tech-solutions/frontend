// WalletWithdrawalHistory.jsx — History › Wallet Withdrawal History (PRD 5.6.5)
// Every dealer wallet and customer deposit withdrawal
// (GET /account/wallet-withdrawals). A row is flagged as a breach when it took
// the balance below zero, or a dealer request went through without a verified
// OTP. Click a row to flag it for review, clear the flag or reverse it.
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
import { MetaRow, Callout } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDate, fmtDateTime, money, moneyShort } from '../utils.js'
import AccountApi from '../../api/AccountApi.ts'
import {
  PAGE_SIZE, usePagedList, searchCustomers, customerLabel, sentence, FORBIDDEN_EMPTY,
} from '../listing.js'

const accountApi = new AccountApi()
const fetchWithdrawals = (q) => accountApi.listWalletWithdrawals(q)

// Values from GET /account/wallet-withdrawals/filters.
const REASONS = [
  { value: '', label: 'Any reason' },
  { value: 'DEALER_REQUEST', label: 'Dealer request' },
  { value: 'EXCESS_COMMISSION_RECOVERY', label: 'Excess commission recovery' },
  { value: 'OVER_CREDIT_CORRECTION', label: 'Over-credit correction' },
  { value: 'DEPOSIT_REFUND', label: 'Deposit refund' },
]
const REASON_LABEL = Object.fromEntries(REASONS.filter((r) => r.value).map((r) => [r.value, r.label]))
const INITIATED = [
  { value: '', label: 'Anyone' },
  { value: 'DEALER', label: 'Dealer' },
  { value: 'COMPANY', label: 'Company' },
]
const PAYOUTS = [
  { value: '', label: 'Any payout' },
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK', label: 'Bank' },
  { value: 'NONE', label: 'No payout' },
]
const AUDIT = [
  { value: '', label: 'All' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'UNDER_REVIEW', label: 'Under review' },
  { value: 'REVERSED', label: 'Reversed' },
]
const AUDIT_TONE = { COMPLETED: 'success', UNDER_REVIEW: 'warning', REVERSED: 'neutral' }
const val = (e) => (e?.target ? e.target.value : e)

/** Below zero after the withdrawal, or a dealer request without a verified OTP. */
const isBreach = (w) =>
  Number(w.balanceAfter) < 0 || (w.initiatedBy === 'DEALER' && String(w.otp || '').toLowerCase() !== 'verified')

function WithdrawalDialog({ row, onClose, onChanged }) {
  const { showToast } = useStore()
  const [mode, setMode] = useState(null) // reverse
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  async function setAudit(status) {
    setBusy(true)
    try {
      await accountApi.setWithdrawalAuditStatus(row.id, status)
      showToast(status === 'UNDER_REVIEW' ? 'Flagged for review' : 'Flag cleared', row.ref)
      onChanged()
    } catch (e) {
      showToast('Could not update the withdrawal', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  async function reverse() {
    setBusy(true)
    try {
      await accountApi.reverseWalletWithdrawal(row.id, reason.trim())
      showToast('Withdrawal reversed', `${money(row.amount)} was credited back to ${row.customerName}.`)
      onChanged()
    } catch (e) {
      showToast('Could not reverse the withdrawal', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  const reversed = row.auditStatus === 'REVERSED'

  return (
    <Dialog
      open
      width={600}
      title={`${row.ref} — ${row.customerName}`}
      description={`${money(row.amount)} from the ${row.balanceType === 'DEPOSIT' ? 'deposit' : 'wallet'} on ${fmtDate(row.date)}`}
      onClose={() => !busy && onClose()}
      footer={
        mode === 'reverse' ? (
          <>
            <Button variant="secondary" onClick={() => setMode(null)} disabled={busy}>Back</Button>
            <Button onClick={reverse} disabled={busy || !reason.trim()}>{busy ? 'Reversing…' : 'Reverse withdrawal'}</Button>
          </>
        ) : reversed ? (
          <Button variant="secondary" onClick={onClose}>Close</Button>
        ) : (
          <>
            {row.auditStatus === 'UNDER_REVIEW'
              ? <Button variant="secondary" iconLeft="check" onClick={() => setAudit('COMPLETED')} disabled={busy}>Clear review flag</Button>
              : <Button variant="secondary" iconLeft="flag" onClick={() => setAudit('UNDER_REVIEW')} disabled={busy}>Flag for review</Button>}
            <Button iconLeft="undo-2" onClick={() => setMode('reverse')} disabled={busy}>Reverse</Button>
          </>
        )
      }
    >
      {mode === 'reverse' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Callout tone="warning" title="This puts the money back">
            {money(row.amount)} is credited back to {row.customerName}'s {row.balanceType === 'DEPOSIT' ? 'deposit' : 'wallet'} and the payout is recorded as returned.
          </Callout>
          <Input label="Reason *" value={reason} onChange={(e) => setReason(e.target.value.slice(0, 300))} placeholder="Why is this withdrawal being reversed?" />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {isBreach(row) && (
            <Callout tone="warning" title="Breach">
              {Number(row.balanceAfter) < 0 ? 'This withdrawal took the balance below zero.' : 'A dealer request went through without a verified OTP.'}
            </Callout>
          )}
          <div>
            <MetaRow label="Customer" value={`${row.customerName} · ${row.customerCode}`} />
            <MetaRow label="Reason" value={REASON_LABEL[row.reason] || sentence(row.reason)} />
            <MetaRow label="Initiated by" value={sentence(row.initiatedBy)} />
            <MetaRow label="Balance before" value={money(row.balanceBefore)} mono />
            <MetaRow label="Amount" value={money(row.amount)} mono />
            <MetaRow label="Balance after" value={money(row.balanceAfter)} mono />
            <MetaRow label="Payout" value={`${sentence(row.payoutKind)}${row.payoutAccount ? ` · ${row.payoutAccount}` : ''}${row.paidVia ? ` · ${row.paidVia}` : ''}`} />
            <MetaRow label="OTP" value={row.otp || '—'} />
            <MetaRow label="Authorised by" value={row.authorisedBy?.name || '—'} />
            <MetaRow label="Processed by" value={row.processedBy?.name || '—'} />
            <MetaRow label="Recorded" value={row.createdAt ? fmtDateTime(row.createdAt) : '—'} />
            <MetaRow label="Audit status" value={<Badge tone={AUDIT_TONE[row.auditStatus] || 'neutral'}>{sentence(row.auditStatus)}</Badge>} />
            {row.reversalReason && <MetaRow label="Reversal reason" value={row.reversalReason} />}
            {row.note && <MetaRow label="Note" value={row.note} />}
          </div>
        </div>
      )}
    </Dialog>
  )
}

export default function WalletWithdrawalHistory({ leaf, moduleLabel, parentLabel }) {
  const [customer, setCustomer] = useState(null)
  const [reason, setReason] = useState('')
  const [initiatedBy, setInitiatedBy] = useState('')
  const [payoutKind, setPayoutKind] = useState('')
  const [auditStatus, setAuditStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState(null)
  const dateError = from && to && to < from ? 'Must be on or after From' : undefined

  const { data, items, summary: s, loading, forbidden, reload } = usePagedList(
    fetchWithdrawals,
    {
      customerId: customer?.id, reason, initiatedBy, payoutKind, auditStatus,
      from: dateError ? undefined : from, to: dateError ? undefined : to, page, size: PAGE_SIZE,
    },
    'Could not load withdrawals',
  )
  const reset = (fn) => (v) => { setPage(0); fn(v) }
  const live = items.filter((w) => w.auditStatus !== 'REVERSED')
  const pageTotal = live.reduce((t, w) => t + (Number(w.amount) || 0), 0)
  const breaches = items.filter(isBreach).length
  const underReview = items.filter((w) => w.auditStatus === 'UNDER_REVIEW').length

  const columns = [
    { key: 'ref', label: 'Reference', width: 100, mono: true },
    { key: 'date', label: 'Date', width: 115, render: (w) => (w.date ? fmtDate(w.date) : '—') },
    { key: 'customer', label: 'Dealer / customer', width: 210, render: (w) => `${w.customerName} · ${w.customerCode}` },
    { key: 'balanceType', label: 'From', width: 90, render: (w) => (w.balanceType === 'DEPOSIT' ? 'Deposit' : 'Wallet') },
    { key: 'initiatedBy', label: 'Initiated by', width: 110, render: (w) => sentence(w.initiatedBy) },
    { key: 'reason', label: 'Reason', width: 200, render: (w) => REASON_LABEL[w.reason] || sentence(w.reason) },
    { key: 'balanceBefore', label: 'Balance before', width: 140, align: 'right', mono: true, render: (w) => money(w.balanceBefore) },
    { key: 'amount', label: 'Withdrawn', width: 130, align: 'right', mono: true, render: (w) => money(w.amount) },
    {
      key: 'balanceAfter', label: 'Balance after', width: 140, align: 'right', mono: true, render: (w) => (
        <span style={{ color: Number(w.balanceAfter) < 0 ? 'var(--danger)' : undefined }}>{money(w.balanceAfter)}</span>
      ),
    },
    { key: 'payout', label: 'Payout', width: 150, render: (w) => `${sentence(w.payoutKind)}${w.payoutAccount ? ` · ${w.payoutAccount}` : ''}` },
    { key: 'otp', label: 'OTP', width: 110, render: (w) => <Badge tone={String(w.otp).toLowerCase() === 'verified' ? 'success' : 'neutral'}>{w.otp || '—'}</Badge> },
    { key: 'processedBy', label: 'Processed by', width: 140, render: (w) => w.processedBy?.name || '—' },
    {
      key: 'auditStatus', label: 'Status', width: 150, render: (w) => (
        <span style={{ display: 'inline-flex', gap: 4 }}>
          <Badge tone={AUDIT_TONE[w.auditStatus] || 'neutral'}>{sentence(w.auditStatus)}</Badge>
          {isBreach(w) && <Badge tone="danger">Breach</Badge>}
        </span>
      ),
    },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel].filter(Boolean)}
      title={leaf?.label || 'Wallet Withdrawal History'}
      icon={leaf?.icon || 'banknote-arrow-down'}
      description="Every withdrawal from a dealer wallet or a customer deposit, with the balance before and after, the OTP check and who processed it. Click a row to flag it for review or reverse it."
      stats={[
        { label: 'Withdrawals', value: fmt(data?.totalItems ?? 0) },
        { label: 'Withdrawn', value: moneyShort(s.totalWithdrawn ?? pageTotal), hint: s.totalWithdrawn == null ? 'this page, excluding reversed' : `${moneyShort(s.dealerInitiated)} by dealers · ${moneyShort(s.companyInitiated)} by company` },
        { label: 'Under review', value: fmt(underReview), hint: 'this page', tone: underReview ? 'warning' : undefined },
        { label: 'Breaches', value: fmt(breaches), hint: 'this page', tone: breaches ? 'negative' : undefined },
      ]}
      columns={columns}
      rows={items}
      tableTitle="Withdrawals"
      onRowClick={setOpen}
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <SearchableSelect label="Dealer / customer" value={customer} onChange={reset(setCustomer)} fetcher={searchCustomers} getOptionLabel={customerLabel} getOptionValue={(c) => c.id} placeholder="Everyone" width={220} />
            <Select label="Reason" options={REASONS} value={reason} onChange={(e) => { setPage(0); setReason(val(e)) }} />
            <Select label="Initiated by" options={INITIATED} value={initiatedBy} onChange={(e) => { setPage(0); setInitiatedBy(val(e)) }} />
            <Select label="Payout" options={PAYOUTS} value={payoutKind} onChange={(e) => { setPage(0); setPayoutKind(val(e)) }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Input label="From" type="date" value={from} onChange={(e) => { setPage(0); setFrom(e.target.value) }} />
            <Input label="To" type="date" value={to} onChange={(e) => { setPage(0); setTo(e.target.value) }} error={dateError} />
            <Segmented options={AUDIT} value={auditStatus} onChange={reset(setAuditStatus)} size="sm" />
          </div>
        </div>
      }
      {...(forbidden ? FORBIDDEN_EMPTY : { emptyTitle: 'No withdrawals', emptyDescription: 'No withdrawal matches these filters.' })}
      footnote="Withdrawals are made under Account › Petty Cash › Payment / Wallet Withdrawal. Reversing one credits the balance back and records the payout as returned."
    >
      {loading && <Loader label="Loading withdrawals…" />}
      {open && <WithdrawalDialog key={open.id} row={open} onClose={() => setOpen(null)} onChanged={() => { setOpen(null); reload() }} />}
    </ReportShell>
  )
}
