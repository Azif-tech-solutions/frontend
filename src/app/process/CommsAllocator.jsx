// import { useState } from 'react'
// import { Badge } from '../../ds/components/core/Badge.jsx'
// import { Button } from '../../ds/components/core/Button.jsx'
// import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
// import { ReportShell } from '../shells/ReportShell.jsx'
// import { ExportButton } from '../../ds/components/data/ExportButton.jsx'
// import { useTableExport } from '../useTableExport.js'
// import { Panel, Callout } from '../shells/Page.jsx'
// import { commissionGuide, commissionSales, commissionRuns } from '../sampleProcess.js'
// import { fmt, money, moneyShort } from '../utils.js'

// const VIEWS = [
//   { value: 'dealer', label: 'By dealer' },
//   { value: 'line', label: 'By product line' },
// ]

// const RATES = Object.fromEntries(commissionGuide.map((c) => [c.code, c]))
// const perUnit = (c) => (c.rateType === 'Percentage' ? (c.price * c.rate) / 100 : c.rate)

// /** Sales joined to their rate. Inactive products earn nothing. */
// const allocations = commissionSales.map((s) => {
//   const rate = RATES[s.code]
//   const eligible = rate && rate.status === 'Active'
//   const unitRate = eligible ? perUnit(rate) : 0
//   return {
//     ...s,
//     product: rate?.product || s.code,
//     rateType: rate?.rateType || '—',
//     unitRate,
//     commission: unitRate * s.qty,
//     eligible,
//   }
// })

// export default function CommsAllocator({ leaf, moduleLabel, parentLabel }) {
//   const [view, setView] = useState('dealer')

//   const byDealer = Object.values(
//     allocations.reduce((acc, a) => {
//       acc[a.dealer] ||= { dealer: a.dealer, products: 0, qty: 0, commission: 0 }
//       acc[a.dealer].products += 1
//       acc[a.dealer].qty += a.qty
//       acc[a.dealer].commission += a.commission
//       return acc
//     }, {})
//   ).sort((a, b) => b.commission - a.commission)

//   const total = allocations.reduce((n, a) => n + a.commission, 0)
//   const totalQty = allocations.reduce((n, a) => n + a.qty, 0)
//   const ineligible = allocations.filter((a) => !a.eligible)

//   const dealerColumns = [
//     { key: 'dealer', label: 'Dealer', width: 260 },
//     { key: 'products', label: 'Products sold', width: 150, align: 'right', mono: true, render: (r) => fmt(r.products) },
//     { key: 'qty', label: 'Units sold', width: 140, align: 'right', mono: true, render: (r) => fmt(r.qty) },
//     { key: 'commission', label: 'Commission earned', width: 200, align: 'right', mono: true, render: (r) => money(r.commission) },
//     {
//       key: 'share', label: 'Share of run', width: 140, align: 'right', mono: true,
//       render: (r) => `${((r.commission / total) * 100).toFixed(1)}%`,
//     },
//   ]

//   const lineColumns = [
//     { key: 'dealer', label: 'Dealer', width: 230 },
//     { key: 'code', label: 'Code', width: 100, mono: true },
//     { key: 'product', label: 'Product', width: 220 },
//     { key: 'qty', label: 'Units sold', width: 135, align: 'right', mono: true, render: (r) => fmt(r.qty) },
//     { key: 'rateType', label: 'Rate type', width: 140 },
//     { key: 'unitRate', label: 'Rate per unit', width: 155, align: 'right', mono: true, render: (r) => money(r.unitRate) },
//     {
//       key: 'commission', label: 'Commission', width: 175, align: 'right', mono: true,
//       render: (r) => (r.eligible ? money(r.commission) : <span style={{ color: 'var(--text-subtle)' }}>—</span>),
//     },
//     {
//       key: 'eligible', label: 'Eligible', width: 130,
//       render: (r) => <Badge tone={r.eligible ? 'success' : 'neutral'}>{r.eligible ? 'Yes' : 'No rate'}</Badge>,
//     },
//   ]

//   const isDealer = view === 'dealer'

//   const title = leaf?.label || 'Comms Allocator'
//   const doExport = useTableExport({
//     columns: isDealer ? dealerColumns : lineColumns,
//     rows: isDealer ? byDealer : allocations,
//     title,
//     emptyHint: 'Run an allocation before exporting.',
//   })

//   return (
//     <ReportShell
//       wide
//       crumbs={[moduleLabel, parentLabel]}
//       title={leaf?.label || 'Comms Allocator'}
//       icon={leaf?.icon}
//       description="Compute and distribute commission to dealers using the rates set in the Comms. Guide, applied to what each dealer actually sold in the period."
//       headerActions={
//         <>
//           <ExportButton onExport={doExport} />
//           <Button iconLeft="play">Run allocation</Button>
//         </>
//       }
//       filters={[
//         { key: 'period', label: 'Commission period', type: 'select', options: [{ value: 'aug', label: 'August 2026' }, { value: 'jul', label: 'July 2026' }, { value: 'jun', label: 'June 2026' }] },
//         { key: 'dealer', label: 'Dealer', type: 'select', options: byDealer.map((d) => ({ value: d.dealer, label: d.dealer })) },
//         { key: 'from', label: 'Period from', type: 'date' },
//         { key: 'to', label: 'Period to', type: 'date' },
//       ]}
//       generateLabel="Recalculate"
//       stats={[
//         { label: 'Dealers in run', value: String(byDealer.length) },
//         { label: 'Units sold', value: fmt(totalQty) },
//         { label: 'Commission payable', value: moneyShort(total) },
//         { label: 'Top earner', value: byDealer[0].dealer.split(' ')[0], hint: moneyShort(byDealer[0].commission) },
//       ]}
//       columns={isDealer ? dealerColumns : lineColumns}
//       rows={isDealer ? byDealer : allocations}
//       totals={isDealer
//         ? { dealer: 'Total', qty: fmt(totalQty), commission: money(total) }
//         : { dealer: 'Total', qty: fmt(totalQty), commission: money(total) }}
//       tableTitle={isDealer ? 'Commission by dealer' : 'Commission by product line'}
//       tableActions={<Segmented options={VIEWS} value={view} onChange={setView} size="sm" />}
//       emptyTitle="No commission to allocate"
//       emptyDescription="No qualifying sales were recorded for the selected period."
//       footnote="Commission is quantity sold multiplied by the rate in force for that product. Products without an active rate in the Comms. Guide earn nothing and are shown as ineligible."
//     >
//       {ineligible.length > 0 && (
//         <Callout tone="warning" icon="triangle-alert" title={`${ineligible.length} sales line${ineligible.length === 1 ? '' : 's'} earned no commission`}>
//           {ineligible.map((a) => a.product).join(', ')} — no active rate exists in the Comms. Guide, so these
//           sales are excluded from the run. Set a rate before allocating if they should qualify.
//         </Callout>
//       )}

//       <Panel title="Previous runs" description="Commission allocations already computed and paid.">
//         <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
//           {commissionRuns.map((r) => (
//             <div key={r.ref} style={{ padding: '14px 16px', background: 'var(--surface-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
//               <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//                 <span style={{ font: 'var(--fw-bold) var(--text-sm)/1.2 var(--font-ui)', color: 'var(--text-strong)' }}>{r.period}</span>
//                 <Badge tone="success">{r.status}</Badge>
//               </div>
//               <div style={{ marginTop: 10, font: 'var(--fw-bold) var(--text-lg)/1 var(--font-mono)', fontVariantNumeric: 'tabular-nums', color: 'var(--text-strong)' }}>
//                 {money(r.total)}
//               </div>
//               <div style={{ marginTop: 8, font: 'var(--type-caption)', color: 'var(--text-subtle)' }}>
//                 {r.ref} · {r.dealers} dealers · run {r.runOn} by {r.runBy}
//               </div>
//             </div>
//           ))}
//         </div>
//       </Panel>
//     </ReportShell>
//   )
// }


import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import { Switch } from '../../ds/components/forms/Switch.jsx'
import { ReportTable } from '../../ds/components/data/ReportTable.jsx'
import { RegisterShell } from '../shells/RegisterShell.jsx'
import { FormShell } from '../shells/FormShell.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { Panel, FieldSet, Callout, EmptyState } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDate, money } from '../utils.js'
import CommunicationApi from '../../api/CommunicationApi.js'
import ShowroomApi from '../../api/ShowroomApi.js'
import AccountApi from '../../api/AccountApi.js'

const communicationApi = new CommunicationApi()
const showroomApi = new ShowroomApi()
const accountApi = new AccountApi()

const PAGE_SIZE = 20
const PAYMENTS_PAGE_SIZE = 100

const BENEFICIARY_TYPES = [
  { value: 'DEALER', label: 'Dealers' },
  { value: 'CORRESPONDENT', label: 'Correspondents' },
]

const PAY_METHODS = [
  { value: 'BANK', label: 'Bank transfer' },
  { value: 'CASH', label: 'Cash' },
  { value: 'WALLET', label: 'Wallet' },
]

/** Bank and cash accounts a commission can be paid from, as Select options. */
function usePayingAccounts() {
  const [bank, setBank] = useState([])
  const [cash, setCash] = useState([])
  useEffect(() => {
    let cancelled = false
    accountApi
      .listBankAccounts({})
      .then((res) => {
        if (cancelled) return
        const list = Array.isArray(res?.data) ? res.data : res?.data?.items || []
        setBank(list.map((a) => ({
          value: a.id,
          label: `${a.code ? `${a.code} · ` : ''}${a.bankName || a.accountName || 'Bank account'} ${a.accountNumberMasked || ''}`.trim(),
        })))
      })
      .catch(() => {})
    accountApi
      .listCashAccounts({})
      .then((res) => {
        if (cancelled) return
        const list = Array.isArray(res?.data) ? res.data : res?.data?.items || []
        setCash(list.map((a) => ({
          value: a.id,
          label: `${a.code ? `${a.code} · ` : ''}${a.name || 'Cash account'}${a.location?.name ? ` (${a.location.name})` : ''}`,
        })))
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])
  return { bank, cash }
}

/** The account the money leaves from must be named for bank and cash payments. */
const accountMissing = (method, bankId, cashId) =>
  (method === 'BANK' && !bankId) || (method === 'CASH' && !cashId)

const VIEWS = [
  { value: 'beneficiary', label: 'By beneficiary' },
  { value: 'line', label: 'By product line' },
]

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
const val = (payload) => {
  if (payload == null) return payload
  if (typeof payload === 'object') {
    if (payload.target && 'value' in payload.target) return payload.target.value
    if ('value' in payload) return payload.value
  }
  return payload
}

const pretty = (s) =>
  String(s || '')
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')

/** `period` may already be a display string or a YYYY-MM string. */
const fmtPeriod = (p) => {
  if (!p) return '—'
  if (/^\d{4}-\d{2}$/.test(p)) {
    const [y, m] = p.split('-')
    return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-GB', {
      month: 'long',
      year: 'numeric',
    })
  }
  return p
}

const statusTone = (s) => {
  const v = String(s || '').toUpperCase()
  if (['COMPLETED', 'PAID'].includes(v)) return 'success'
  if (['APPROVED'].includes(v)) return 'info'
  if (['DRAFT', 'PENDING', 'PENDING_APPROVAL', 'PENDING_CONFIRMATION'].includes(v)) return 'warning'
  return 'neutral'
}

const isApproved = (s) => String(s || '').toUpperCase() === 'APPROVED'
const isTerminal = (s) =>
  ['COMPLETED', 'PAID', 'CANCELLED', 'CANCELED'].includes(String(s || '').toUpperCase())

const isSameDay = (iso) => {
  if (!iso) return false
  const d = new Date(iso)
  const n = new Date()
  return (
    d.getFullYear() === n.getFullYear() &&
    d.getMonth() === n.getMonth() &&
    d.getDate() === n.getDate()
  )
}

const RUN_STATUSES = [
  { value: '', label: 'All statuses' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'PART_PAID', label: 'Part paid' },
  { value: 'PAID', label: 'Paid' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

const todayMonth = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/* ------------------------------------------------------------------ */
/*  Create run                                                         */
/* ------------------------------------------------------------------ */
function CreateRunForm({ crumbs, locations, onBack, onCreated }) {
  const { showToast } = useStore()
  const [beneficiaryType, setBeneficiaryType] = useState('DEALER')
  const [periodMonth, setPeriodMonth] = useState(todayMonth())
  const [locationId, setLocationId] = useState('') // optional
  const [allowOpenPeriod, setAllowOpenPeriod] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // A run is normally only allowed once the month has ended (PERIOD_NOT_CLOSED otherwise).
  const periodOpen = periodMonth && periodMonth >= todayMonth()

  const missing = []
  if (!periodMonth) missing.push('Period')
  const canSubmit = missing.length === 0 && !submitting

  async function submit() {
    if (!canSubmit) return
    setSubmitting(true)
    try {
      // locationId is only included when the user picked one; the backend
      // treats an absent locationId as "all locations in scope".
      const body = { beneficiaryType, periodMonth }
      if (locationId) body.locationId = locationId
      if (periodOpen && allowOpenPeriod) body.allowOpenPeriod = true

      const res = await communicationApi.calculateAllocationRun(body)
      const header = res?.data?.header
      showToast(
        'Allocation run created',
        `${header?.ref || 'Run'} · ${fmtPeriod(header?.period || periodMonth)}`
      )
      onCreated(header?.id)
    } catch (e) {
      showToast('Could not create run', e.message, true)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      {submitting && <Loader overlay label="Calculating allocation…" />}
      <FormShell
        crumbs={crumbs}
        title="New allocation run"
        icon="play"
        description="Calculate a commission run for a period. The run pulls qualifying sales and applies the rates currently set in the Comms. Guide."
        headerActions={
          <Button variant="ghost" iconLeft="arrow-left" onClick={onBack}>
            Back to runs
          </Button>
        }
        submitLabel="Calculate run"
        onSubmit={submit}
        onCancel={onBack}
        submitDisabled={!canSubmit}
        note="A run starts as a draft. Recalculate, cancel, or approve it before making payments."
        aside={
          <Panel title="What happens next">
            <div
              style={{
                font: 'var(--type-caption)',
                color: 'var(--text-muted)',
                lineHeight: 1.7,
              }}
            >
              The run is computed as a <strong>draft</strong>. Review the beneficiary totals
              and product-line breakdown, then approve to lock the totals before making
              payments.
            </div>
          </Panel>
        }
      >
        {missing.length > 0 && (
          <Callout
            tone="warning"
            icon="circle-alert"
            title="Complete these to enable “Calculate run”"
            style={{ marginBottom: 14 }}
          >
            {missing.join(' · ')}
          </Callout>
        )}
        <Panel title="Run parameters" description="Every beneficiary in scope is computed for the period.">
          <FieldSet columns={2}>
            <Select
              label="Beneficiary type"
              options={BENEFICIARY_TYPES}
              value={beneficiaryType}
              onChange={(v) => setBeneficiaryType(val(v))}
            />
            <Input
              label="Period (month) *"
              type="month"
              value={periodMonth}
              onChange={(e) => setPeriodMonth(val(e))}
            />
            <Select
              label="Location (optional)"
              options={locations}
              value={locationId}
              onChange={(v) => setLocationId(val(v))}
              placeholder="All locations"
            />
          </FieldSet>
          <div
            style={{
              font: 'var(--type-caption)',
              color: 'var(--text-muted)',
              marginTop: 10,
            }}
          >
            Leave blank to compute every factory and showroom in scope.
          </div>
          {periodOpen && (
            <Callout
              tone={allowOpenPeriod ? 'warning' : 'info'}
              icon="calendar-clock"
              title={`${fmtPeriod(periodMonth)} has not closed yet`}
              style={{ marginTop: 14 }}
            >
              <div style={{ marginBottom: 10 }}>
                Runs are normally calculated after the month ends. To see what has built up so far without
                creating a run, use <strong>Accrued Commission</strong>. Admins can still calculate an early run for testing.
              </div>
              <Switch label="Calculate before the period closes (admin / testing)" checked={allowOpenPeriod} onChange={setAllowOpenPeriod} />
            </Callout>
          )}
        </Panel>
      </FormShell>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Run detail                                                         */
/* ------------------------------------------------------------------ */
function RunDetail({ crumbs, runId, onBack }) {
  const { showToast } = useStore()
  const [run, setRun] = useState(null)
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('beneficiary')
  const [busy, setBusy] = useState(false)

  const [payments, setPayments] = useState([])
  const [loadingPayments, setLoadingPayments] = useState(false)

  // run-level dialogs
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [approveOpen, setApproveOpen] = useState(false)
  const [approveTotal, setApproveTotal] = useState('')
  const [payAllOpen, setPayAllOpen] = useState(false)
  const [payAllMethod, setPayAllMethod] = useState('BANK')
  const [payAllBankId, setPayAllBankId] = useState('')
  const [payAllCashId, setPayAllCashId] = useState('')
  const accounts = usePayingAccounts()

  // per-beneficiary pay dialog
  const [payRow, setPayRow] = useState(null) // the beneficiary row
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState('BANK')
  const [payBankAccountId, setPayBankAccountId] = useState('')
  const [payCashAccountId, setPayCashAccountId] = useState('')
  const [payPaidVia, setPayPaidVia] = useState('')
  const [payNote, setPayNote] = useState('')

  // reverse-payment dialog
  const [reverseRow, setReverseRow] = useState(null) // the payment row
  const [reverseReason, setReverseReason] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await communicationApi.getAllocationRun(runId, view)
      setRun(res?.data)
    } catch (e) {
      showToast('Could not load run', e.message, true)
    } finally {
      setLoading(false)
    }
  }, [runId, view, showToast])

  useEffect(() => {
    load()
  }, [load])

  const loadPayments = useCallback(async () => {
    setLoadingPayments(true)
    try {
      const res = await communicationApi.listAllocationRunPayments({
        runId,
        page: 0,
        size: PAYMENTS_PAGE_SIZE,
      })
      setPayments(res?.data?.items || [])
    } catch (e) {
      showToast('Could not load payments', e.message, true)
    } finally {
      setLoadingPayments(false)
    }
  }, [runId, showToast])

  useEffect(() => {
    loadPayments()
  }, [loadPayments])

  const header = run?.header
  const beneficiaries = run?.beneficiaries || []
  const lines = run?.lines || []
  const status = header?.status

  const showDraftActions = !!status && !isTerminal(status) && !isApproved(status)
  const showPayAll = isApproved(status)

  /* --- Run-level actions -------------------------------------------- */

  async function recalculate() {
    setBusy(true)
    try {
      await communicationApi.recalculateAllocationRun(runId)
      showToast('Run recalculated', 'The draft totals have been refreshed.')
      await load()
    } catch (e) {
      showToast('Could not recalculate', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  async function doCancel() {
    setBusy(true)
    try {
      await communicationApi.cancelAllocationRun(runId, cancelReason.trim())
      showToast('Run cancelled', 'No further payments can be made for this run.')
      setCancelOpen(false)
      setCancelReason('')
      await load()
    } catch (e) {
      showToast('Could not cancel run', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  async function doApprove() {
    setBusy(true)
    try {
      await communicationApi.approveAllocationRun(runId, Number(approveTotal) || 0)
      showToast('Run approved', 'Totals are locked. Payments can now be made.')
      setApproveOpen(false)
      setApproveTotal('')
      await load()
    } catch (e) {
      showToast('Could not approve run', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  async function doPayAll() {
    setBusy(true)
    try {
      const body = { method: payAllMethod }
      if (payAllMethod === 'BANK') body.bankAccountId = payAllBankId
      if (payAllMethod === 'CASH') body.cashAccountId = payAllCashId
      await communicationApi.payAll_AllocationRunPayment(runId, body)
      showToast('Payments issued', 'Every outstanding beneficiary has been paid.')
      setPayAllOpen(false)
      await Promise.all([load(), loadPayments()])
    } catch (e) {
      showToast('Could not pay beneficiaries', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  /* --- Pay a single beneficiary ------------------------------------- */

  function openPay(row) {
    setPayRow(row)
    setPayAmount(String(row.outstanding || 0))
    setPayMethod('BANK')
    setPayBankAccountId('')
    setPayCashAccountId('')
    setPayPaidVia('')
    setPayNote('')
  }

  async function doPay() {
    if (!payRow) return
    const amount = Number(payAmount)
    const outstanding = Number(payRow.outstanding) || 0
    if (!(amount > 0) || amount > outstanding) return

    setBusy(true)
    try {
      const credentials = {
        runId,
        beneficiaryId: payRow.beneficiary?.id,
        amount,
        method: payMethod,
        paidVia: payPaidVia.trim(),
        note: payNote.trim(),
      }
      if (payMethod === 'BANK') credentials.bankAccountId = payBankAccountId
      if (payMethod === 'CASH') credentials.cashAccountId = payCashAccountId

      await communicationApi.createAllocationRunPayment(credentials)
      showToast(
        'Payment recorded',
        `${money(amount)} to ${payRow.beneficiary?.name || 'beneficiary'}`
      )
      setPayRow(null)
      await Promise.all([load(), loadPayments()])
    } catch (e) {
      showToast('Could not record payment', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  const payErr = (() => {
    if (!payRow) return ''
    const n = Number(payAmount)
    if (!(n > 0)) return 'Enter an amount greater than zero'
    if (n > (Number(payRow.outstanding) || 0)) return 'Amount exceeds the outstanding balance'
    if (payMethod === 'BANK' && !payBankAccountId) return 'Choose the bank account the money is paid from'
    if (payMethod === 'CASH' && !payCashAccountId) return 'Choose the cash account the money is paid from'
    return ''
  })()

  /* --- Reverse a payment -------------------------------------------- */

  function openReverse(payment) {
    setReverseRow(payment)
    setReverseReason('')
  }

  async function doReverse() {
    if (!reverseRow || !reverseReason.trim()) return
    setBusy(true)
    try {
      await communicationApi.reverseAllocationRunPayment(reverseRow.id, reverseReason.trim())
      showToast('Payment reversed', reverseRow.ref)
      setReverseRow(null)
      await Promise.all([load(), loadPayments()])
    } catch (e) {
      showToast('Could not reverse payment', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  /* --- Columns ------------------------------------------------------ */

  const beneficiaryColumns = [
    {
      key: 'beneficiary',
      label: 'Beneficiary',
      width: 260,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.beneficiary?.name || '—'}</div>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              color: 'var(--text-muted)',
              fontSize: 12,
            }}
          >
            {r.beneficiary?.code || ''}
          </div>
        </div>
      ),
    },
    { key: 'region', label: 'Region', width: 130, render: (r) => r.region || '—' },
    {
      key: 'products',
      label: 'Products',
      width: 110,
      align: 'right',
      mono: true,
      render: (r) => fmt(r.products),
    },
    {
      key: 'units',
      label: 'Units',
      width: 110,
      align: 'right',
      mono: true,
      render: (r) => fmt(r.units),
    },
    {
      key: 'commission',
      label: 'Commission',
      width: 160,
      align: 'right',
      mono: true,
      render: (r) => money(r.commission || 0),
    },
    {
      key: 'sharePct',
      label: 'Share',
      width: 100,
      align: 'right',
      mono: true,
      render: (r) => `${Number(r.sharePct || 0).toFixed(1)}%`,
    },
    {
      key: 'paid',
      label: 'Paid',
      width: 140,
      align: 'right',
      mono: true,
      render: (r) => money(r.paid || 0),
    },
    {
      key: 'outstanding',
      label: 'Outstanding',
      width: 150,
      align: 'right',
      mono: true,
      render: (r) => money(r.outstanding || 0),
    },
    {
      key: 'action',
      label: '',
      width: 100,
      render: (r) => {
        if (!showPayAll) return null
        if (!(Number(r.outstanding) > 0)) return null
        return (
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              openPay(r)
            }}
          >
            Pay
          </Button>
        )
      },
    },
  ]

  const lineColumns = [
    {
      key: 'beneficiary',
      label: 'Beneficiary',
      width: 200,
      render: (r) => r.beneficiary?.name || '—',
    },
    { key: 'itemCode', label: 'Code', width: 100, mono: true },
    { key: 'product', label: 'Product', width: 200 },
    {
      key: 'qtySold',
      label: 'Qty sold',
      width: 110,
      align: 'right',
      mono: true,
      render: (r) => fmt(r.qtySold),
    },
    {
      key: 'qtyReturned',
      label: 'Returns',
      width: 110,
      align: 'right',
      mono: true,
      render: (r) => fmt(r.qtyReturned),
    },
    {
      key: 'netQty',
      label: 'Net qty',
      width: 110,
      align: 'right',
      mono: true,
      render: (r) => fmt(r.netQty),
    },
    { key: 'rateType', label: 'Rate type', width: 140, render: (r) => pretty(r.rateType) },
    {
      key: 'unitRate',
      label: 'Rate / unit',
      width: 140,
      align: 'right',
      mono: true,
      render: (r) => money(r.unitRate || 0),
    },
    {
      key: 'commission',
      label: 'Commission',
      width: 150,
      align: 'right',
      mono: true,
      render: (r) => money(r.commission || 0),
    },
    {
      key: 'eligible',
      label: 'Eligible',
      width: 110,
      render: (r) => {
        const ok = r.eligible === true || String(r.eligible || '').toUpperCase() === 'YES'
        return <Badge tone={ok ? 'success' : 'neutral'}>{String(r.eligible || '—')}</Badge>
      },
    },
    { key: 'lateFromPeriod', label: 'Late from', width: 130, render: (r) => r.lateFromPeriod || '—' },
  ]

  const paymentColumns = [
    { key: 'ref', label: 'Ref', width: 130, mono: true },
    {
      key: 'beneficiary',
      label: 'Beneficiary',
      width: 220,
      render: (p) => p.beneficiary?.name || '—',
    },
    {
      key: 'amount',
      label: 'Amount',
      width: 140,
      align: 'right',
      mono: true,
      render: (p) => money(p.amount || 0),
    },
    { key: 'method', label: 'Method', width: 110, render: (p) => pretty(p.method) },
    { key: 'paidVia', label: 'Paid via', width: 160, render: (p) => p.paidVia || '—' },
    {
      key: 'paidAt',
      label: 'Paid at',
      width: 150,
      render: (p) => (p.paidAt ? fmtDate(p.paidAt) : '—'),
    },
    {
      key: 'status',
      label: 'Status',
      width: 120,
      render: (p) => <Badge tone={statusTone(p.status)}>{pretty(p.status)}</Badge>,
    },
    { key: 'note', label: 'Note', width: 200, render: (p) => p.note || '—' },
    {
      key: 'action',
      label: '',
      width: 100,
      render: (p) => {
        if (String(p.status || '').toUpperCase() === 'REVERSED') return null
        if (!isSameDay(p.paidAt)) return null
        return (
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              openReverse(p)
            }}
          >
            Reverse
          </Button>
        )
      },
    },
  ]

  const columns = view === 'beneficiary' ? beneficiaryColumns : lineColumns
  const rows = view === 'beneficiary' ? beneficiaries : lines

  const sumPaid = beneficiaries.reduce((n, b) => n + (b.paid || 0), 0)
  const sumOutstanding = beneficiaries.reduce((n, b) => n + (b.outstanding || 0), 0)

  const totals =
    view === 'beneficiary'
      ? {
          beneficiary: 'Total',
          products: fmt(beneficiaries.reduce((n, b) => n + (b.products || 0), 0)),
          units: fmt(beneficiaries.reduce((n, b) => n + (b.units || 0), 0)),
          commission: money(beneficiaries.reduce((n, b) => n + (b.commission || 0), 0)),
          paid: money(sumPaid),
          outstanding: money(sumOutstanding),
        }
      : {
          beneficiary: 'Total',
          qtySold: fmt(lines.reduce((n, l) => n + (l.qtySold || 0), 0)),
          qtyReturned: fmt(lines.reduce((n, l) => n + (l.qtyReturned || 0), 0)),
          netQty: fmt(lines.reduce((n, l) => n + (l.netQty || 0), 0)),
          commission: money(lines.reduce((n, l) => n + (l.commission || 0), 0)),
        }

  return (
    <>
      {busy && <Loader overlay label="Working…" />}
      <ReportShell
        wide
        crumbs={crumbs}
        title={`${fmtPeriod(header?.period)} — ${pretty(header?.beneficiaryType)}`}
        icon="play"
        description={`Run ${header?.ref || ''} · created ${
          header?.runOn ? fmtDate(header.runOn) : '—'
        } by ${header?.runBy?.name || '—'}. ${header?.beneficiaries ?? 0} beneficiaries in scope.`}
        headerActions={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {showDraftActions && (
              <>
                <Button variant="secondary" iconLeft="rotate-cw" onClick={recalculate}>
                  Recalculate
                </Button>
                <Button
                  variant="secondary"
                  iconLeft="x"
                  onClick={() => {
                    setCancelReason('')
                    setCancelOpen(true)
                  }}
                >
                  Cancel
                </Button>
                <Button
                  iconLeft="check"
                  onClick={() => {
                    setApproveTotal(String(header?.commissionPayable || 0))
                    setApproveOpen(true)
                  }}
                >
                  Approve
                </Button>
              </>
            )}
            {showPayAll && sumOutstanding > 0 && (
              <Button
                iconLeft="banknote"
                onClick={() => {
                  setPayAllMethod('BANK')
                  setPayAllBankId('')
                  setPayAllCashId('')
                  setPayAllOpen(true)
                }}
              >
                Pay all
              </Button>
            )}
            <Button variant="ghost" iconLeft="arrow-left" onClick={onBack}>
              Back to runs
            </Button>
          </div>
        }
        stats={[
          { label: 'Status', value: pretty(status) },
          { label: 'Beneficiaries', value: fmt(header?.beneficiaries || 0) },
          { label: 'Units', value: fmt(header?.units || 0) },
          { label: 'Commission payable', value: money(header?.commissionPayable || 0) },
          ...(beneficiaries.length > 0
            ? [
                { label: 'Paid', value: money(sumPaid) },
                {
                  label: 'Outstanding',
                  value: money(sumOutstanding),
                  tone: sumOutstanding > 0 ? 'warning' : undefined,
                },
              ]
            : []),
          ...(header?.topEarner
            ? [
                {
                  label: 'Top earner',
                  value: header.topEarner.name,
                  hint: money(header.topEarner.amount || 0),
                },
              ]
            : []),
        ]}
        columns={columns}
        rows={rows}
        totals={totals}
        tableTitle={
          view === 'beneficiary' ? 'Commission by beneficiary' : 'Commission by product line'
        }
        tableActions={<Segmented options={VIEWS} value={view} onChange={setView} size="sm" />}
        emptyTitle="Nothing to show yet"
        emptyDescription={
          view === 'beneficiary' ? 'No beneficiaries in this run.' : 'No product lines in this run.'
        }
        footnote={
          view === 'beneficiary'
            ? 'Outstanding is the unpaid balance after prior payments. Approving the run locks the totals. Approved runs can be paid per beneficiary or in one batch.'
            : 'Commission is net quantity multiplied by the rate in force. Lines marked ineligible contributed nothing.'
        }
      >
        {header?.ineligible?.lines > 0 && (
          <Callout
            tone="warning"
            icon="triangle-alert"
            title={`${header.ineligible.lines} line${
              header.ineligible.lines === 1 ? '' : 's'
            } earned no commission`}
          >
            {header.ineligible.products?.join(', ') ||
              'Some products have no active rate in the Comms. Guide.'}
          </Callout>
        )}
        {header?.pendingConfirmation?.lines > 0 && (
          <Callout
            tone="info"
            icon="clock"
            title={`${header.pendingConfirmation.lines} line${
              header.pendingConfirmation.lines === 1 ? '' : 's'
            } pending confirmation`}
          >
            Value at stake: {money(header.pendingConfirmation.value || 0)}. These will be
            included once confirmed.
          </Callout>
        )}

        <Panel title="Payments" description="Payments already issued against this run.">
          {loadingPayments && (
            <div style={{ color: 'var(--text-muted)' }}>Loading payments…</div>
          )}
          {!loadingPayments && payments.length === 0 && (
            <EmptyState
              compact
              icon="banknote"
              title="No payments yet"
              description={
                showPayAll
                  ? 'Use “Pay” on a beneficiary line or “Pay all” to issue payments.'
                  : 'Approve the run first — payments can only be recorded after approval.'
              }
            />
          )}
          {!loadingPayments && payments.length > 0 && (
            <ReportTable
              columns={paymentColumns}
              rows={payments}
              rowKey={(p) => p.id}
              stickyHeader={false}
            />
          )}
        </Panel>
      </ReportShell>

      {/* Cancel dialog */}
      <Dialog
        open={cancelOpen}
        title="Cancel this allocation run?"
        onClose={() => setCancelOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelOpen(false)}>
              Keep run
            </Button>
            <Button onClick={doCancel} disabled={!cancelReason.trim()}>
              Cancel run
            </Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ color: 'var(--text-muted)', font: 'var(--type-body)' }}>
            Cancelling is permanent. No further payments can be made against this run.
          </div>
          <Input
            label="Reason *"
            value={cancelReason}
            onChange={(e) => setCancelReason(val(e))}
            placeholder="Why is this run being cancelled?"
          />
        </div>
      </Dialog>

      {/* Approve dialog */}
      <Dialog
        open={approveOpen}
        title="Approve this allocation run?"
        onClose={() => setApproveOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setApproveOpen(false)}>
              Not yet
            </Button>
            <Button onClick={doApprove} disabled={!approveTotal}>
              Approve run
            </Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ color: 'var(--text-muted)', font: 'var(--type-body)' }}>
            The expected total is compared against the computed commission. If they differ,
            the approval is rejected.
          </div>
          <Input
            label="Expected commission total (₦) *"
            type="number"
            value={approveTotal}
            onChange={(e) => setApproveTotal(val(e))}
          />
        </div>
      </Dialog>

      {/* Pay-all dialog */}
      <Dialog
        open={payAllOpen}
        title="Pay every outstanding beneficiary?"
        onClose={() => setPayAllOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPayAllOpen(false)}>
              Not yet
            </Button>
            <Button onClick={doPayAll} disabled={accountMissing(payAllMethod, payAllBankId, payAllCashId)}>Pay all</Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ color: 'var(--text-muted)', font: 'var(--type-body)' }}>
            Every beneficiary with an outstanding balance will be paid in one batch.
          </div>
          <Select
            label="Payment method"
            options={PAY_METHODS}
            value={payAllMethod}
            onChange={(v) => setPayAllMethod(val(v))}
          />
          {payAllMethod === 'BANK' && (
            <Select
              label="Paid from bank account *"
              options={accounts.bank}
              value={payAllBankId}
              onChange={(v) => setPayAllBankId(val(v))}
              placeholder={accounts.bank.length ? 'Choose a bank account' : 'No bank accounts found'}
            />
          )}
          {payAllMethod === 'CASH' && (
            <Select
              label="Paid from cash account *"
              options={accounts.cash}
              value={payAllCashId}
              onChange={(v) => setPayAllCashId(val(v))}
              placeholder={accounts.cash.length ? 'Choose a cash account' : 'No cash accounts found'}
            />
          )}
          {payAllMethod === 'WALLET' && (
            <div style={{ color: 'var(--text-muted)', font: 'var(--type-caption)' }}>
              Each beneficiary's commission is credited to their wallet.
            </div>
          )}
        </div>
      </Dialog>

      {/* Pay one beneficiary */}
      <Dialog
        open={!!payRow}
        title={
          payRow
            ? `Pay ${payRow.beneficiary?.name || 'beneficiary'}`
            : 'Record payment'
        }
        onClose={() => setPayRow(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPayRow(null)}>
              Cancel
            </Button>
            <Button onClick={doPay} disabled={!!payErr}>
              Record payment
            </Button>
          </>
        }
      >
        {payRow && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
                padding: '12px 14px',
                background: 'var(--surface-sunken)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              <div>
                <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>
                  Commission
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                  {money(payRow.commission || 0)}
                </div>
              </div>
              <div>
                <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>
                  Outstanding
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                  {money(payRow.outstanding || 0)}
                </div>
              </div>
            </div>

            <FieldSet columns={2}>
              <Input
                label="Amount (₦) *"
                type="number"
                value={payAmount}
                onChange={(e) => setPayAmount(val(e))}
                error={
                  payErr && Number(payAmount) > (Number(payRow.outstanding) || 0)
                    ? payErr
                    : undefined
                }
              />
              <Select
                label="Method *"
                options={PAY_METHODS}
                value={payMethod}
                onChange={(v) => setPayMethod(val(v))}
              />
            </FieldSet>

            {payMethod === 'BANK' && (
              <Select
                label="Paid from bank account *"
                options={accounts.bank}
                value={payBankAccountId}
                onChange={(v) => setPayBankAccountId(val(v))}
                placeholder={accounts.bank.length ? 'Choose a bank account' : 'No bank accounts found'}
              />
            )}
            {payMethod === 'CASH' && (
              <Select
                label="Paid from cash account *"
                options={accounts.cash}
                value={payCashAccountId}
                onChange={(v) => setPayCashAccountId(val(v))}
                placeholder={accounts.cash.length ? 'Choose a cash account' : 'No cash accounts found'}
              />
            )}

            <Input
              label="Paid via / reference"
              value={payPaidVia}
              onChange={(e) => setPayPaidVia(val(e))}
              placeholder="e.g. GTB 0123456789 · teller ref 441"
              hint="Printed on the payment record for reconciliation."
            />
            <Input
              label="Note"
              value={payNote}
              onChange={(e) => setPayNote(val(e))}
              placeholder="Optional remark"
            />

            {payErr && (
              <div style={{ font: 'var(--type-caption)', color: 'var(--danger)' }}>
                {payErr}
              </div>
            )}
          </div>
        )}
      </Dialog>

      {/* Reverse payment */}
      <Dialog
        open={!!reverseRow}
        title={reverseRow ? `Reverse payment ${reverseRow.ref}` : 'Reverse payment'}
        onClose={() => setReverseRow(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReverseRow(null)}>
              Keep payment
            </Button>
            <Button onClick={doReverse} disabled={!reverseReason.trim()}>
              Reverse
            </Button>
          </>
        }
      >
        {reverseRow && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ color: 'var(--text-muted)', font: 'var(--type-body)' }}>
              {money(reverseRow.amount || 0)} to {reverseRow.beneficiary?.name || 'beneficiary'}{' '}
              on {reverseRow.paidAt ? fmtDate(reverseRow.paidAt) : '—'}. Reversing puts the
              amount back into the beneficiary's outstanding balance. Same-day only.
            </div>
            <Input
              label="Reason *"
              value={reverseReason}
              onChange={(e) => setReverseReason(val(e))}
              placeholder="Why is this payment being reversed?"
            />
          </div>
        )}
      </Dialog>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Main page                                                          */
/* ------------------------------------------------------------------ */
export default function CommsAllocator({ leaf, moduleLabel, parentLabel }) {
  const { showToast, factories } = useStore()
  const crumbs = [moduleLabel, parentLabel, leaf?.label].filter(Boolean)

  const [mode, setMode] = useState('list') // list | create | detail
  const [selectedRunId, setSelectedRunId] = useState(null)

  // List state
  const [rows, setRows] = useState([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(false)
  const [beneficiaryType, setBeneficiaryType] = useState('DEALER')
  const [runStatus, setRunStatus] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  // Showrooms for the location dropdown (fetched once)
  const [showrooms, setShowrooms] = useState([])
  useEffect(() => {
    showroomApi
      .listShowrooms({ page: 0, size: 200 })
      .then((res) => setShowrooms(res?.data?.items || []))
      .catch(() => {
        /* location dropdown degrades to factories only */
      })
  }, [])

  const locations = useMemo(
    () => [
      ...factories.map((f) => ({ value: f.id, label: `Factory · ${f.name}` })),
      ...showrooms.map((s) => ({ value: s.id, label: `Showroom · ${s.name}` })),
    ],
    [factories, showrooms]
  )

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await communicationApi.listAllocationRuns({
        beneficiaryType,
        status: runStatus || undefined,
        page,
        size: PAGE_SIZE,
      })
      const paged = res.data
      setRows(paged.items || [])
      setTotalPages(paged.totalPages || 0)
      setTotalItems(paged.totalItems || 0)
    } catch (e) {
      showToast('Could not load allocation runs', e.message, true)
    } finally {
      setLoading(false)
    }
    // refreshKey in deps: bumping it forces a re-fetch when returning from a mutation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beneficiaryType, runStatus, page, showToast, refreshKey])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    setPage(0)
  }, [beneficiaryType, runStatus])

  const backToList = useCallback(() => {
    setMode('list')
    setSelectedRunId(null)
    setRefreshKey((k) => k + 1)
  }, [])

  if (mode === 'create') {
    return (
      <CreateRunForm
        crumbs={crumbs}
        locations={locations}
        onBack={() => setMode('list')}
        onCreated={(id) => {
          setSelectedRunId(id)
          setMode('detail')
          setRefreshKey((k) => k + 1)
        }}
      />
    )
  }

  if (mode === 'detail' && selectedRunId) {
    return <RunDetail crumbs={crumbs} runId={selectedRunId} onBack={backToList} />
  }

  const columns = [
    { key: 'ref', label: 'Ref', width: 130, mono: true },
    { key: 'period', label: 'Period', width: 160, render: (r) => fmtPeriod(r.period) },
    {
      key: 'beneficiaryType',
      label: 'Beneficiaries',
      width: 150,
      render: (r) => pretty(r.beneficiaryType),
    },
    {
      key: 'beneficiaries',
      label: 'Count',
      width: 100,
      align: 'right',
      mono: true,
      render: (r) => fmt(r.beneficiaries),
    },
    {
      key: 'total',
      label: 'Total',
      width: 150,
      align: 'right',
      mono: true,
      render: (r) => money(r.total || 0),
    },
    {
      key: 'paid',
      label: 'Paid',
      width: 150,
      align: 'right',
      mono: true,
      render: (r) => money(r.paid || 0),
    },
    {
      key: 'outstanding',
      label: 'Outstanding',
      width: 150,
      align: 'right',
      mono: true,
      render: (r) => money(r.outstanding || 0),
    },
    {
      key: 'status',
      label: 'Status',
      width: 130,
      render: (r) => <Badge tone={statusTone(r.status)}>{pretty(r.status)}</Badge>,
    },
    {
      key: 'runOn',
      label: 'Run on',
      width: 150,
      render: (r) => (r.runOn ? fmtDate(r.runOn) : '—'),
    },
    { key: 'runBy', label: 'Run by', width: 170, render: (r) => r.runBy?.name || '—' },
  ]

  const totalCommission = rows.reduce((n, r) => n + (r.total || 0), 0)
  const totalPaid = rows.reduce((n, r) => n + (r.paid || 0), 0)
  const totalOutstanding = rows.reduce((n, r) => n + (r.outstanding || 0), 0)

  return (
    <>
      {loading && <Loader overlay label="Loading allocation runs…" />}
      <RegisterShell
        wide
        crumbs={[moduleLabel, parentLabel]}
        title={leaf?.label || 'Comms Allocator'}
        icon={leaf?.icon}
        description="Compute and distribute commission to beneficiaries using the rates set in the Comms. Guide. Each run captures the qualifying sales for a period at a chosen location."
        createLabel="New run"
        onCreate={() => setMode('create')}
        pagination={{
          page,
          pageCount: totalPages,
          pageSize: PAGE_SIZE,
          total: totalItems,
          onPage: setPage,
        }}
        filters={
          <>
            <Select
              options={BENEFICIARY_TYPES}
              value={beneficiaryType}
              onChange={(v) => setBeneficiaryType(val(v))}
              style={{ width: 180 }}
            />
            <Select
              options={RUN_STATUSES}
              value={runStatus}
              onChange={(v) => setRunStatus(val(v))}
              style={{ width: 170 }}
            />
          </>
        }
        stats={[
          { label: 'Runs', value: String(totalItems) },
          { label: 'Commission (page)', value: money(totalCommission) },
          { label: 'Paid (page)', value: money(totalPaid) },
          {
            label: 'Outstanding (page)',
            value: money(totalOutstanding),
            tone: totalOutstanding > 0 ? 'warning' : undefined,
          },
        ]}
        columns={columns}
        rows={rows}
        onRowClick={(r) => {
          setSelectedRunId(r.id)
          setMode('detail')
        }}
        emptyTitle="No allocation runs yet"
        emptyDescription="Create your first run to compute commission for a period."
        footnote="Each run is computed at a single location (or across all locations when none is chosen). Click a run to review beneficiaries, product-line breakdown and payments."
      />
    </>
  )
}