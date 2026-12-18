// CommsPayments.jsx — Process Guide › Commission › Commission Payments
// Every commission payment across all runs (GET /communication/payments),
// filterable by beneficiary type, beneficiary and method. A payment can be
// reversed on the day it was made (POST /communication/payments/{id}/reverse).
import { useCallback, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDateTime, money, moneyShort } from '../utils.js'
import CommunicationApi from '../../api/CommunicationApi.ts'
import CustomerApi from '../../api/CustomerApi.ts'
import { PAGE_SIZE, usePagedList, searchDealers, customerLabel, sentence, FORBIDDEN_EMPTY } from '../listing.js'

const communicationApi = new CommunicationApi()
const customerApi = new CustomerApi()
const fetchPayments = (q) => communicationApi.listAllocationRunPayments(q)

const BENEFICIARY_TYPES = [
  { value: 'CORRESPONDENT', label: 'Correspondents' },
  { value: 'DEALER', label: 'Dealers' },
]
const METHODS = [
  { value: '', label: 'Any method' },
  { value: 'WALLET', label: 'Wallet' },
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK', label: 'Bank' },
]

const searchCorrespondents = async ({ q }) => {
  const res = await customerApi.listCorrespondents({ q: q || undefined, page: 0, size: 20 })
  return res?.data?.items || []
}

const isReversed = (p) => /REVERS/i.test(p.status || '')
const isToday = (iso) => {
  if (!iso) return false
  const d = new Date(iso)
  const n = new Date()
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate()
}

export default function CommsPayments({ leaf, moduleLabel, parentLabel }) {
  const { showToast } = useStore()
  const [beneficiaryType, setBeneficiaryType] = useState('CORRESPONDENT')
  const [beneficiary, setBeneficiary] = useState(null)
  const [method, setMethod] = useState('')
  const [page, setPage] = useState(0)
  const [reversing, setReversing] = useState(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const { data, items, loading, forbidden, reload } = usePagedList(
    fetchPayments,
    { beneficiaryType, beneficiaryId: beneficiary?.id, method, page, size: PAGE_SIZE },
    'Could not load commission payments',
  )

  const beneficiaryFetcher = useCallback(
    (args) => (beneficiaryType === 'DEALER' ? searchDealers(args) : searchCorrespondents(args)),
    [beneficiaryType],
  )

  async function reverse() {
    if (!reason.trim()) return
    setBusy(true)
    try {
      await communicationApi.reverseAllocationRunPayment(reversing.id, reason.trim())
      showToast('Payment reversed', `${reversing.ref} · ${money(reversing.amount)}`)
      setReversing(null)
      setReason('')
      reload()
    } catch (e) {
      showToast('Could not reverse payment', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  const live = items.filter((p) => !isReversed(p))
  const paidTotal = live.reduce((n, p) => n + Number(p.amount || 0), 0)
  const byMethod = (m) => live.filter((p) => String(p.method).toUpperCase() === m).reduce((n, p) => n + Number(p.amount || 0), 0)

  const columns = [
    { key: 'ref', label: 'Ref', width: 120, mono: true },
    { key: 'runRef', label: 'Run', width: 100, mono: true, render: (p) => p.runRef || '—' },
    { key: 'beneficiary', label: 'Beneficiary', width: 220, render: (p) => p.beneficiary?.name || '—', exportValue: (p) => p.beneficiary?.name || '' },
    { key: 'amount', label: 'Amount', width: 140, align: 'right', mono: true, render: (p) => money(p.amount) },
    { key: 'method', label: 'Method', width: 100, render: (p) => sentence(p.method) },
    { key: 'paidVia', label: 'Paid via', width: 160, render: (p) => p.paidVia || '—' },
    { key: 'paidAt', label: 'Paid', width: 170, render: (p) => (p.paidAt ? fmtDateTime(p.paidAt) : '—') },
    { key: 'paidBy', label: 'Paid by', width: 150, render: (p) => p.paidBy?.name || '—' },
    { key: 'status', label: 'Status', width: 110, render: (p) => <Badge tone={isReversed(p) ? 'neutral' : 'success'}>{sentence(p.status) || 'Paid'}</Badge> },
    { key: 'note', label: 'Note', width: 200, render: (p) => p.note || '—' },
    {
      key: 'actions', label: '', width: 110,
      render: (p) =>
        !isReversed(p) && isToday(p.paidAt) ? (
          <Button variant="ghost" size="sm" iconLeft="undo-2" onClick={(e) => { e.stopPropagation(); setReason(''); setReversing(p) }}>Reverse</Button>
        ) : null,
    },
  ]

  const resetTo = (setter) => (v) => { setPage(0); setter(v) }

  return (
    <>
      <Dialog
        open={!!reversing}
        width={460}
        title={reversing ? `Reverse payment ${reversing.ref}?` : ''}
        description={reversing ? `${money(reversing.amount)} to ${reversing.beneficiary?.name || 'the beneficiary'} goes back to outstanding on run ${reversing.runRef || ''}. Only today's payments can be reversed.` : ''}
        onClose={() => !busy && setReversing(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReversing(null)} disabled={busy}>Cancel</Button>
            <Button variant="danger" iconLeft="undo-2" onClick={reverse} disabled={busy || !reason.trim()}>{busy ? 'Reversing…' : 'Reverse payment'}</Button>
          </>
        }
      >
        <Input label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Paid to the wrong account" />
      </Dialog>

      <ReportShell
        wide
        crumbs={[moduleLabel, parentLabel].filter(Boolean)}
        title={leaf?.label || 'Commission Payments'}
        icon={leaf?.icon || 'banknote'}
        description="Every commission payment made from an approved run, whichever run it came from. Payments are made in the Comms Allocator; a payment made today can be reversed here."
        stats={[
          { label: 'Payments', value: fmt(data?.totalItems ?? items.length) },
          { label: 'Paid (this page)', value: moneyShort(paidTotal) },
          { label: 'To wallets', value: moneyShort(byMethod('WALLET')), hint: 'This page' },
          { label: 'Cash / bank', value: moneyShort(byMethod('CASH') + byMethod('BANK')), hint: 'This page' },
        ]}
        columns={columns}
        rows={items}
        tableTitle="Payments"
        pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
        tableActions={
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Segmented options={BENEFICIARY_TYPES} value={beneficiaryType} onChange={(v) => { setPage(0); setBeneficiary(null); setBeneficiaryType(v) }} size="sm" />
            <SearchableSelect
              key={beneficiaryType}
              label={beneficiaryType === 'DEALER' ? 'Dealer' : 'Correspondent'}
              value={beneficiary}
              onChange={resetTo(setBeneficiary)}
              fetcher={beneficiaryFetcher}
              getOptionLabel={(b) => (beneficiaryType === 'DEALER' ? customerLabel(b) : `${b.name}${b.code ? ` · ${b.code}` : ''}`)}
              getOptionValue={(b) => b.id}
              placeholder="Everyone"
              width={220}
            />
            <Select label="Method" options={METHODS} value={method} onChange={(e) => { setPage(0); setMethod(e?.target ? e.target.value : e) }} />
          </div>
        }
        {...(forbidden ? FORBIDDEN_EMPTY : { emptyTitle: 'No commission payments', emptyDescription: 'No payments match these filters. Payments are made from an approved run in the Comms Allocator.' })}
        footnote="Reversing puts the amount back as outstanding on its run, and a wallet payment is taken back out of the wallet."
      >
        {loading && <Loader label="Loading payments…" />}
      </ReportShell>
    </>
  )
}
