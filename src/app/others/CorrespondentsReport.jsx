// import { useState } from 'react'
// import { Badge } from '../../ds/components/core/Badge.jsx'
// import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
// import { ReportShell } from '../shells/ReportShell.jsx'
// import { showrooms } from '../sampleShowroom.js'
// import { correspondents } from '../sampleProcess.js'
// import { repActivity } from '../sampleOthers.js'
// import { fmt, money, moneyShort } from '../utils.js'

// const VIEWS = [
//   { value: 'rep', label: 'By representative' },
//   { value: 'customer', label: 'By customer' },
// ]

// export default function CorrespondentsReport({ leaf, moduleLabel, parentLabel }) {
//   const [view, setView] = useState('rep')

//   const byRep = Object.values(
//     repActivity.reduce((acc, r) => {
//       acc[r.rep] ||= { rep: r.rep, showroom: r.showroom, customers: 0, newCustomers: 0, transactions: 0, units: 0, revenue: 0 }
//       acc[r.rep].customers += 1
//       acc[r.rep].newCustomers += r.newCustomer ? 1 : 0
//       acc[r.rep].transactions += r.transactions
//       acc[r.rep].units += r.units
//       acc[r.rep].revenue += r.revenue
//       return acc
//     }, {})
//   ).sort((a, b) => b.revenue - a.revenue)

//   const revenue = repActivity.reduce((n, r) => n + r.revenue, 0)
//   const units = repActivity.reduce((n, r) => n + r.units, 0)
//   const transactions = repActivity.reduce((n, r) => n + r.transactions, 0)
//   const newCustomers = repActivity.filter((r) => r.newCustomer).length

//   const repColumns = [
//     { key: 'rep', label: 'Sales representative', width: 220 },
//     { key: 'showroom', label: 'Showroom', width: 190 },
//     { key: 'customers', label: 'Customers served', width: 175, align: 'right', mono: true, render: (r) => fmt(r.customers) },
//     {
//       key: 'newCustomers', label: 'New customers', width: 165, align: 'right', mono: true,
//       render: (r) => (r.newCustomers ? <span style={{ color: 'var(--success)' }}>{fmt(r.newCustomers)}</span> : '—'),
//     },
//     { key: 'transactions', label: 'Transactions', width: 150, align: 'right', mono: true, render: (r) => fmt(r.transactions) },
//     { key: 'units', label: 'Units sold', width: 140, align: 'right', mono: true, render: (r) => fmt(r.units) },
//     { key: 'revenue', label: 'Revenue generated', width: 195, align: 'right', mono: true, render: (r) => money(r.revenue) },
//     {
//       key: 'share', label: 'Contribution', width: 145, align: 'right', mono: true,
//       render: (r) => `${((r.revenue / revenue) * 100).toFixed(1)}%`,
//     },
//   ]

//   const customerColumns = [
//     { key: 'rep', label: 'Sales representative', width: 210 },
//     { key: 'customer', label: 'Customer', width: 250 },
//     {
//       key: 'newCustomer', label: 'Relationship', width: 160,
//       render: (r) => <Badge tone={r.newCustomer ? 'success' : 'neutral'}>{r.newCustomer ? 'Brought in' : 'Existing'}</Badge>,
//     },
//     { key: 'showroom', label: 'Showroom', width: 190 },
//     { key: 'transactions', label: 'Transactions', width: 150, align: 'right', mono: true, render: (r) => fmt(r.transactions) },
//     { key: 'units', label: 'Units sold', width: 140, align: 'right', mono: true, render: (r) => fmt(r.units) },
//     { key: 'revenue', label: 'Transaction value', width: 190, align: 'right', mono: true, render: (r) => money(r.revenue) },
//   ]

//   const isRep = view === 'rep'

//   return (
//     <ReportShell
//       wide
//       crumbs={[moduleLabel, parentLabel]}
//       title={leaf?.label || 'Correspondents Report'}
//       icon={leaf?.icon}
//       description="Sales representative activity within a showroom and period — the customers each attended to or brought in, the products sold, and the revenue their activity generated for the company."
//       filters={[
//         { key: 'rep', label: 'Sales representative', type: 'select', options: correspondents.filter((c) => c.status === 'Assigned').map((c) => ({ value: c.name, label: c.name })) },
//         { key: 'showroom', label: 'Showroom', type: 'select', options: showrooms },
//         { key: 'from', label: 'Date from', type: 'date' },
//         { key: 'to', label: 'Date to', type: 'date' },
//       ]}
//       stats={[
//         { label: 'Revenue generated', value: moneyShort(revenue), delta: `${transactions} transactions` },
//         { label: 'Units sold', value: fmt(units) },
//         { label: 'Customers brought in', value: String(newCustomers), tone: 'positive', hint: 'New relationships' },
//         { label: 'Top performer', value: byRep[0].rep.split(' ')[0], hint: moneyShort(byRep[0].revenue) },
//       ]}
//       columns={isRep ? repColumns : customerColumns}
//       rows={isRep ? byRep : repActivity}
//       totals={{ rep: 'Total', transactions: fmt(transactions), units: fmt(units), revenue: money(revenue) }}
//       tableTitle={isRep ? 'Performance by representative' : 'Customers attended to'}
//       tableActions={<Segmented options={VIEWS} value={view} onChange={setView} size="sm" />}
//       emptyTitle="No representative activity in this period"
//       emptyDescription="Widen the date range or change the showroom filter, then generate again."
//       footnote="Contribution shows each representative's share of revenue generated in the period. Customers marked as brought in were first introduced to the company by that representative."
//     />
//   )
// }
import { useCallback, useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { fmt, money, moneyShort } from '../utils.js'
import { useStore } from '../store.jsx'
import { PERIOD_OPTIONS, periodRange, matchPeriod } from '../periods.js'
import ShowroomApi from '../../api/ShowroomApi.js'
import CustomerApi from '../../api/CustomerApi.js' // listCorrespondents
import CommunicationsApi from '../../api/CommunicationApi.js' // getCorrespondentsReports

const showroomApi = new ShowroomApi()
const customerApi = new CustomerApi()
const communicationsApi = new CommunicationsApi()

// local YYYY-MM-DD (toISOString would shift the day for users ahead of UTC)
const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const today = () => ymd(new Date())
const startOfMonth = () => {
  const d = new Date()
  return ymd(new Date(d.getFullYear(), d.getMonth(), 1))
}

const VIEWS = [
  { value: 'rep', label: 'By representative' },
  { value: 'customer', label: 'By customer' },
]

const EMPTY_STATS = { reps: 0, customersServed: 0, newCustomers: 0, revenue: 0, topRep: { revenue: 0 } }

// Local-time yyyy-mm-dd (toISOString would shift the day for timezones ahead of UTC)
const toISODate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

// Default period: first of the current month through today
const defaultFrom = () => {
  const n = new Date()
  return toISODate(new Date(n.getFullYear(), n.getMonth(), 1))
}
const defaultTo = () => toISODate(new Date())

// ---------- fetchers ----------
// Defined outside the component so the reference is stable
// (SearchableSelect refetches whenever `fetcher` changes).
const searchLocations = async ({ q }) => {
  const res = await showroomApi.lookupPickerWithAreas({ q: q || undefined })
  return res?.data || []
}

const locationLabel = (l) => l.label || l.name
const locationValue = (l) => l.id

const correspondentLabel = (c) => c.name
const correspondentValue = (c) => c.id

export default function CorrespondentsReport({ leaf, moduleLabel, parentLabel }) {
  const { showToast } = useStore()

  const [view, setView] = useState('rep')
  const [location, setLocation] = useState(null) // selected showroom object
  const [correspondent, setCorrespondent] = useState(null) // selected correspondent object
  const [from, setFrom] = useState(startOfMonth)
  const [to, setTo] = useState(today)

  const [reps, setReps] = useState([])
  const [customers, setCustomers] = useState([])
  const [stats, setStats] = useState(EMPTY_STATS)
  const [loading, setLoading] = useState(false)

  const locationId = location?.id

  // both dates are required, and the range must be valid
  const fromError = !from ? 'Required' : undefined
  const toError = !to ? 'Required' : from && to < from ? 'Must be on or after From' : undefined
  const datesValid = !fromError && !toError

  // Rebuilt only when the showroom changes, which makes the correspondent
  // dropdown refetch with the new locationId the next time it opens.
  const searchCorrespondents = useCallback(
    async ({ q }) => {
      const res = await customerApi.listCorrespondents({
        q: q || undefined,
        locationId: locationId || undefined,
        page: 0,
        size: 20,
      })
      return res?.data?.items || []
    },
    [locationId]
  )

  function onLocationChange(next) {
    setLocation(next)
    setCorrespondent(null) // the old correspondent may not belong to the new showroom
  }

  // ---------- load report ----------
  useEffect(() => {
    if (!datesValid) {
      setReps([])
      setCustomers([])
      setStats(EMPTY_STATS)
      return
    }
    let cancelled = false
    setLoading(true)
    communicationsApi
      .getCorrespondentsReports({
        view,
        locationId: locationId || undefined,
        correspondentId: correspondent?.id || undefined,
        from,
        to,
      })
      .then((res) => {
        if (cancelled) return
        const d = res?.data
        setReps([...(d?.reps || [])].sort((a, b) => b.revenue - a.revenue))
        setCustomers(d?.customers || [])
        setStats(d?.stats || EMPTY_STATS)
      })
      .catch((e) => !cancelled && showToast('Could not load report', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [view, locationId, correspondent?.id, from, to, datesValid, showToast])

  const isRep = view === 'rep'

  // ---------- columns ----------
  const repColumns = [
    {
      key: 'rep', label: 'Sales representative', width: 230,
      render: (r) => (
        <div>
          <div>{r.rep}</div>
          <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>{r.repCode}</div>
        </div>
      ),
    },
    { key: 'region', label: 'Region', width: 150, render: (r) => r.region || '—' },
    { key: 'customers', label: 'Customers served', width: 175, align: 'right', mono: true, render: (r) => fmt(r.customers) },
    {
      key: 'newCustomers', label: 'New customers', width: 165, align: 'right', mono: true,
      render: (r) => (r.newCustomers ? <span style={{ color: 'var(--success)' }}>{fmt(r.newCustomers)}</span> : '—'),
    },
    { key: 'transactions', label: 'Transactions', width: 150, align: 'right', mono: true, render: (r) => fmt(r.transactions) },
    { key: 'units', label: 'Units sold', width: 140, align: 'right', mono: true, render: (r) => fmt(r.units) },
    { key: 'revenue', label: 'Revenue generated', width: 195, align: 'right', mono: true, render: (r) => money(r.revenue) },
    // NOTE: if the API returns sharePct as a fraction (0.25) rather than a percent (25), multiply by 100
    { key: 'sharePct', label: 'Contribution', width: 145, align: 'right', mono: true, render: (r) => `${Number(r.sharePct || 0).toFixed(1)}%` },
    {
      key: 'pendingConfirmationValue', label: 'Pending confirmation', width: 200, align: 'right', mono: true,
      render: (r) => (r.pendingConfirmationValue ? money(r.pendingConfirmationValue) : '—'),
    },
  ]

  const customerColumns = [
    {
      key: 'rep', label: 'Sales representative', width: 220,
      render: (r) => (
        <div>
          <div>{r.rep}</div>
          <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>{r.repCode}</div>
        </div>
      ),
    },
    {
      key: 'customer', label: 'Customer', width: 260,
      render: (r) => (
        <div>
          <div>{r.customer}</div>
          <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>{r.customerCode}</div>
        </div>
      ),
    },
    {
      key: 'newCustomer', label: 'Relationship', width: 160,
      render: (r) => <Badge tone={r.newCustomer ? 'success' : 'neutral'}>{r.newCustomer ? 'Brought in' : 'Existing'}</Badge>,
    },
    { key: 'transactions', label: 'Transactions', width: 150, align: 'right', mono: true, render: (r) => fmt(r.transactions) },
    { key: 'units', label: 'Units sold', width: 140, align: 'right', mono: true, render: (r) => fmt(r.units) },
    { key: 'revenue', label: 'Transaction value', width: 190, align: 'right', mono: true, render: (r) => money(r.revenue) },
    {
      key: 'pendingConfirmationValue', label: 'Pending confirmation', width: 200, align: 'right', mono: true,
      render: (r) => (r.pendingConfirmationValue ? money(r.pendingConfirmationValue) : '—'),
    },
  ]

  // ---------- rows & totals ----------
  const rows = isRep
    ? reps.map((r) => ({ ...r, id: r.repCode || r.rep }))
    : customers.map((c) => ({ ...c, id: `${c.repCode}-${c.customerCode}` }))

  const sum = (key) => rows.reduce((n, r) => n + (r[key] || 0), 0)

  const totals = {
    rep: 'Total',
    transactions: fmt(sum('transactions')),
    units: fmt(sum('units')),
    revenue: money(sum('revenue')),
    pendingConfirmationValue: sum('pendingConfirmationValue') ? money(sum('pendingConfirmationValue')) : '—',
  }

  // The API only returns the top rep's revenue, not the name, so the name
  // comes from the rep view's first row (sorted by revenue) when we have it.
  const topRepName = isRep && reps.length ? reps[0].rep.split(' ')[0] : '—'

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel]}
      title={leaf?.label || 'Correspondents Report'}
      icon={leaf?.icon}
      description="Sales representative activity within a showroom and period — the customers each attended to or brought in, the products sold, and the revenue their activity generated for the company."
      stats={[
        { label: 'Revenue generated', value: moneyShort(stats.revenue || 0), delta: `${stats.reps || 0} representatives` },
        { label: 'Customers served', value: fmt(stats.customersServed || 0) },
        { label: 'Customers brought in', value: String(stats.newCustomers || 0), tone: 'positive', hint: 'New relationships' },
        { label: 'Top performer', value: topRepName, hint: moneyShort(stats.topRep?.revenue || 0) },
      ]}
      columns={isRep ? repColumns : customerColumns}
      rows={rows}
      totals={rows.length ? totals : undefined}
      tableTitle={isRep ? 'Performance by representative' : 'Customers attended to'}
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
          <SearchableSelect
            label="Showroom"
            value={location}
            onChange={onLocationChange}
            fetcher={searchLocations}
            getOptionLabel={locationLabel}
            getOptionValue={locationValue}
            placeholder="All showrooms"
            width={220}
          />
          <SearchableSelect
            label="Correspondent"
            value={correspondent}
            onChange={setCorrespondent}
            fetcher={searchCorrespondents}
            getOptionLabel={correspondentLabel}
            getOptionValue={correspondentValue}
            placeholder={location ? `In ${locationLabel(location)}` : 'All correspondents'}
            width={220}
          />
          <Segmented
            options={PERIOD_OPTIONS}
            value={matchPeriod(from, to)}
            onChange={(k) => { const r = periodRange(k); if (r) { setFrom(r.from); setTo(r.to) } }}
            size="sm"
          />
          <Input label="From *" type="date" value={from} onChange={(e) => setFrom(e.target.value)} error={fromError} />
          <Input label="To *" type="date" value={to} onChange={(e) => setTo(e.target.value)} error={toError} />
          <Segmented options={VIEWS} value={view} onChange={setView} size="sm" />
        </div>
      }
      emptyTitle={datesValid ? 'No representative activity in this period' : 'Choose a date range'}
      emptyDescription={
        datesValid
          ? 'Widen the date range or change the showroom filter.'
          : 'Both From and To dates are required to generate the report.'
      }
      footnote="Contribution shows each representative's share of revenue generated in the period. Customers marked as brought in were first introduced to the company by that representative. Pending confirmation is value awaiting confirmation."
    >
      {loading && <Loader label="Loading report…" />}
    </ReportShell>
  )
}