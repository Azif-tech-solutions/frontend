// CashierOperations.jsx — Audit › Cashier Operations
// What cashiers have been doing: every till session (opening float, cash
// expected vs counted, the variance) from GET /cashier/till-sessions, and
// every cashier action (sales, voids, discounts, waybills, till open/close)
// from the activity log filtered to the cashier module.
import { useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDateTime, money, moneyShort } from '../utils.js'
import { PERIOD_OPTIONS, periodRange, matchPeriod } from '../periods.js'
import CashierApi from '../../api/CashierApi.ts'
import ActivityLog from './ActivityLog.jsx'
import { searchLocations, searchMembers } from './auditShared.js'

const cashierApi = new CashierApi()
const PAGE_SIZE = 50

const TABS = [
  { value: 'tills', label: 'Till sessions', icon: 'wallet' },
  { value: 'activity', label: 'Cashier activity', icon: 'list' },
]

const STATUSES = [
  { value: '', label: 'All' },
  { value: 'OPEN', label: 'Open' },
  { value: 'CLOSED', label: 'Closed' },
]

function Variance({ v }) {
  if (v == null) return '—'
  const n = Number(v)
  if (n === 0) return <span style={{ color: 'var(--success)' }}>{money(0)}</span>
  return <span style={{ color: 'var(--danger)', fontWeight: 600 }}>{n > 0 ? '+' : ''}{money(n)}</span>
}

function TillSessionsTab({ leaf, moduleLabel, parentLabel, tab, onTabChange }) {
  const { showToast } = useStore()
  const init = periodRange('month')
  const [from, setFrom] = useState(init.from)
  const [to, setTo] = useState(init.to)
  const [showroom, setShowroom] = useState(null)
  const [cashier, setCashier] = useState(null)
  const [status, setStatus] = useState('')
  const [varianceOnly, setVarianceOnly] = useState(false)
  const [page, setPage] = useState(0)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)

  const dateError = from && to && to < from ? 'Must be on or after From' : undefined

  useEffect(() => {
    if (dateError) return
    let cancelled = false
    cashierApi
      .listCashierTillSessions({
        locationId: showroom?.id || undefined,
        cashierUserId: cashier?.id || undefined,
        status: status || undefined,
        withVarianceOnly: varianceOnly || undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        size: PAGE_SIZE,
      })
      .then((res) => { if (!cancelled) setResult(res?.data || null) })
      .catch((e) => !cancelled && showToast('Could not load till sessions', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [showroom?.id, cashier?.id, status, varianceOnly, from, to, page, dateError, showToast])

  const first = (fn) => (v) => { setPage(0); fn(v) }
  const items = result?.items || []
  const open = items.filter((s) => s.status === 'OPEN')
  const withVariance = items.filter((s) => s.variance != null && Number(s.variance) !== 0)
  const netVariance = items.reduce((n, s) => n + (Number(s.variance) || 0), 0)
  const cashNow = open.reduce((n, s) => n + (Number(s.running?.expectedCashNow) || 0), 0)

  const columns = [
    { key: 'till', label: 'Till', width: 190, render: (s) => `${s.till?.name || '—'}${s.till?.code ? ` · ${s.till.code}` : ''}` },
    { key: 'location', label: 'Showroom', width: 170, render: (s) => s.location?.name || '—' },
    { key: 'cashier', label: 'Cashier', width: 160, render: (s) => s.cashier?.name || s.cashier?.email || '—' },
    { key: 'status', label: 'Status', width: 110, render: (s) => <Badge tone={s.status === 'OPEN' ? 'info' : s.forceClosed ? 'warning' : 'neutral'}>{s.status === 'OPEN' ? 'Open' : s.forceClosed ? 'Force-closed' : 'Closed'}</Badge> },
    { key: 'openedAt', label: 'Opened', width: 160, render: (s) => fmtDateTime(s.openedAt) },
    { key: 'closedAt', label: 'Closed', width: 160, render: (s) => (s.closedAt ? fmtDateTime(s.closedAt) : '—') },
    { key: 'openingFloat', label: 'Opening float', width: 130, align: 'right', mono: true, render: (s) => money(s.openingFloat || 0) },
    { key: 'sales', label: 'Sales', width: 80, align: 'right', mono: true, render: (s) => (s.running ? fmt(s.running.salesCount) : '—') },
    { key: 'expected', label: 'Cash expected', width: 140, align: 'right', mono: true, render: (s) => money((s.status === 'OPEN' ? s.running?.expectedCashNow : s.expectedCash) || 0) },
    { key: 'countedCash', label: 'Cash counted', width: 130, align: 'right', mono: true, render: (s) => (s.countedCash == null ? '—' : money(s.countedCash)) },
    { key: 'variance', label: 'Variance', width: 120, align: 'right', mono: true, render: (s) => <Variance v={s.variance} /> },
    { key: 'closedBy', label: 'Closed by', width: 150, render: (s) => s.closedBy?.name || '—' },
    { key: 'closeNote', label: 'Note', width: 200, render: (s) => s.closeNote || '—' },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel]}
      title={leaf?.label || 'Cashier Operations'}
      icon={leaf?.icon}
      tabs={TABS}
      tab={tab}
      onTabChange={onTabChange}
      description="Every till session: who opened it, the opening float, the cash expected against the cash counted at close, and any shortage or overage. Switch to Cashier activity for each sale, void, discount and waybill."
      stats={[
        { label: 'Sessions', value: fmt(result?.totalItems || 0) },
        { label: 'Open now (this page)', value: String(open.length), hint: open.length ? `${moneyShort(cashNow)} cash in tills` : undefined },
        { label: 'With a variance (this page)', value: String(withVariance.length), tone: withVariance.length ? 'negative' : undefined },
        { label: 'Net variance (this page)', value: money(netVariance), tone: netVariance ? 'negative' : undefined },
      ]}
      columns={columns}
      rows={items.map((s) => ({ ...s, id: s.id }))}
      tableTitle="Till sessions"
      pagination={{ page, pageCount: result?.totalPages || 0, pageSize: PAGE_SIZE, total: result?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
          <SearchableSelect label="Showroom" value={showroom} onChange={first(setShowroom)} fetcher={searchLocations} getOptionLabel={(l) => l.label} getOptionValue={(l) => l.id} placeholder="All showrooms" width={210} />
          <SearchableSelect label="Cashier" value={cashier} onChange={first(setCashier)} fetcher={searchMembers} getOptionLabel={(m) => m.label} getOptionValue={(m) => m.id} placeholder="All cashiers" width={200} />
          <Segmented options={STATUSES} value={status} onChange={first(setStatus)} size="sm" />
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, font: 'var(--type-ui)', color: 'var(--text-strong)', cursor: 'pointer', paddingBottom: 6 }}>
            <input type="checkbox" checked={varianceOnly} onChange={(e) => first(setVarianceOnly)(e.target.checked)} />
            Variance only
          </label>
          <Segmented
            options={PERIOD_OPTIONS}
            value={matchPeriod(from, to)}
            onChange={(k) => { const r = periodRange(k); if (r) { setPage(0); setFrom(r.from); setTo(r.to) } }}
            size="sm"
          />
          <Input label="From" type="date" value={from} onChange={(e) => { setPage(0); setFrom(e.target.value) }} />
          <Input label="To" type="date" value={to} onChange={(e) => { setPage(0); setTo(e.target.value) }} error={dateError} />
        </div>
      }
      emptyTitle="No till sessions"
      emptyDescription="No till was opened in this period with these filters."
      footnote="Variance = cash counted − cash expected when the till was closed. A negative variance is a shortage. Open sessions show the cash expected so far."
    >
      {loading && <Loader label="Loading till sessions…" />}
    </ReportShell>
  )
}

export default function CashierOperations(props) {
  const [tab, setTab] = useState('tills')
  if (tab === 'activity') {
    return (
      <ActivityLog
        {...props}
        fixedModule="cashier"
        title={props.leaf?.label || 'Cashier Operations'}
        description="Every cashier action — sales completed, invoiced and voided, discounts, pro-formas, waybills, tills opened and closed — with who did it, where and when. Click an entry for its details and the history of that sale or document."
        tabs={TABS}
        tab={tab}
        onTabChange={setTab}
      />
    )
  }
  return <TillSessionsTab {...props} tab={tab} onTabChange={setTab} />
}
