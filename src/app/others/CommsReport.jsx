// import { Badge } from '../../ds/components/core/Badge.jsx'
// import { ReportShell } from '../shells/ReportShell.jsx'
// import { Statement } from '../shells/Statement.jsx'
// import { regions } from '../sampleProcess.js'
// import { unpaidCommissions } from '../sampleOthers.js'
// import { money, moneyShort } from '../utils.js'

// export default function CommsReport({ leaf, moduleLabel, parentLabel }) {
//   const rows = unpaidCommissions.map((c) => ({ ...c, outstanding: c.earned - c.paid }))
//   const current = rows.filter((c) => c.period === 'August 2026')

//   const earned = rows.reduce((n, c) => n + c.earned, 0)
//   const paid = rows.reduce((n, c) => n + c.paid, 0)
//   const outstanding = earned - paid

//   const byAgent = Object.values(
//     rows.reduce((acc, c) => {
//       acc[c.agent] ||= { label: c.agent, outstanding: 0, periods: 0 }
//       acc[c.agent].outstanding += c.outstanding
//       acc[c.agent].periods += 1
//       return acc
//     }, {})
//   ).filter((a) => a.outstanding > 0).sort((a, b) => b.outstanding - a.outstanding)

//   const columns = [
//     { key: 'agent', label: 'Agent', width: 210 },
//     { key: 'code', label: 'Code', width: 110, mono: true },
//     { key: 'region', label: 'Region', width: 180 },
//     { key: 'period', label: 'Period', width: 150 },
//     { key: 'dealers', label: 'Dealers', width: 110, align: 'right', mono: true },
//     { key: 'sales', label: 'Sales generated', width: 180, align: 'right', mono: true, render: (c) => money(c.sales) },
//     { key: 'earned', label: 'Commission earned', width: 190, align: 'right', mono: true, render: (c) => money(c.earned) },
//     {
//       key: 'paid', label: 'Paid to date', width: 165, align: 'right', mono: true,
//       render: (c) => (c.paid ? money(c.paid) : '—'),
//     },
//     {
//       key: 'outstanding', label: 'Unpaid balance', width: 180, align: 'right', mono: true,
//       render: (c) => (c.outstanding ? <span style={{ color: 'var(--danger)' }}>{money(c.outstanding)}</span> : money(0)),
//     },
//     {
//       key: 'status', label: 'Status', width: 140,
//       render: (c) => <Badge tone={c.outstanding === 0 ? 'success' : c.paid ? 'warning' : 'danger'}>
//         {c.outstanding === 0 ? 'Settled' : c.paid ? 'Part paid' : 'Unpaid'}
//       </Badge>,
//     },
//   ]

//   return (
//     <ReportShell
//       wide
//       crumbs={[moduleLabel, parentLabel]}
//       title={leaf?.label || 'Comms. Report'}
//       icon={leaf?.icon}
//       description="Agents and the commission still owed to them for a chosen month, based on completed sales and the allocations run for that period."
//       filters={[
//         { key: 'period', label: 'Month', type: 'select', options: [{ value: 'aug', label: 'August 2026' }, { value: 'jul', label: 'July 2026' }, { value: 'jun', label: 'June 2026' }] },
//         { key: 'agent', label: 'Agent', type: 'select', options: [...new Set(rows.map((c) => c.agent))].map((a) => ({ value: a, label: a })) },
//         { key: 'region', label: 'Region', type: 'select', options: regions },
//         { key: 'status', label: 'Status', type: 'select', options: [{ value: 'unpaid', label: 'Unpaid' }, { value: 'part', label: 'Part paid' }, { value: 'settled', label: 'Settled' }] },
//       ]}
//       stats={[
//         { label: 'Commission earned', value: moneyShort(earned) },
//         { label: 'Paid to date', value: moneyShort(paid) },
//         { label: 'Outstanding', value: moneyShort(outstanding), tone: 'negative', delta: `${byAgent.length} agents owed` },
//         { label: 'Current month', value: moneyShort(current.reduce((n, c) => n + c.outstanding, 0)), hint: 'August 2026' },
//       ]}
//       columns={columns}
//       rows={rows}
//       totals={{ agent: 'Total', earned: money(earned), paid: money(paid), outstanding: money(outstanding) }}
//       tableTitle="Commission by agent and period"
//       emptyTitle="No commission records for this period"
//       emptyDescription="Run an allocation in Comms Allocator to generate commission for the period."
//       footnote="Commission is earned once an allocation run completes, and stays outstanding until paid. Amounts here reconcile to dealer commissions shown within operating expenses on the SCI Report."
//     >
//       <Statement
//         columns={['Outstanding']}
//         sections={[
//           {
//             title: 'Unpaid balance by agent',
//             tone: 'negative',
//             rows: byAgent.map((a) => ({
//               label: a.label,
//               note: `${a.periods} period${a.periods === 1 ? '' : 's'} with activity`,
//               values: [money(a.outstanding)],
//             })),
//             subtotal: { label: 'Total outstanding', values: [money(outstanding)] },
//           },
//         ]}
//         result={{
//           label: 'Commission payable',
//           note: `Owed to ${byAgent.length} agents across all periods with an unsettled balance.`,
//           values: [money(outstanding)],
//           tone: 'negative',
//         }}
//       />
//     </ReportShell>
//   )
// }
import { useCallback, useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { Statement } from '../shells/Statement.jsx'
import { money, moneyShort } from '../utils.js'
import { useStore } from '../store.jsx'
import ShowroomApi from '../../api/ShowroomApi.js'
import CustomerApi from '../../api/CustomerApi.js' // listCustomers, listCorrespondents
import CommunicationsApi from '../../api/CommunicationApi.js' // getCommissionsReport

const showroomApi = new ShowroomApi()
const customerApi = new CustomerApi()
const communicationsApi = new CommunicationsApi()

const PAGE_SIZE = 200

const BENEFICIARY_TYPES = [
  { value: 'ALL', label: 'All' },
  { value: 'DEALER', label: 'Dealers' },
  { value: 'CORRESPONDENT', label: 'Correspondents' },
]

// local YYYY-MM-DD (toISOString would shift the day for users ahead of UTC)
const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const today = () => ymd(new Date())
const startOfMonth = () => {
  const d = new Date()
  return ymd(new Date(d.getFullYear(), d.getMonth(), 1))
}

// ---------- fetchers ----------
// Defined outside the component so the references are stable
// (SearchableSelect refetches whenever `fetcher` changes).
const searchLocations = async ({ q }) => {
  const res = await showroomApi.lookupPickerWithAreas({ q: q || undefined })
  return res?.data || []
}

const searchDealers = async ({ q }) => {
  const res = await customerApi.listCustomers({
    q: q || undefined,
    type: 'AUTHORISED_DEALER', // adjust if your CustomerDealerType uses another value
    page: 0,
    size: 20,
  })
  return res?.data?.items || []
}

const locationLabel = (l) => l.label || l.name
const byId = (o) => o.id
const byName = (o) => o.name

const statusOf = (c) => (c.outstanding === 0 ? 'settled' : c.paid ? 'part' : 'unpaid')

export default function CommsReport({ leaf, moduleLabel, parentLabel }) {
  const { showToast } = useStore()

  const [location, setLocation] = useState(null)
  const [correspondent, setCorrespondent] = useState(null) // filter by correspondent
  const [beneficiaryType, setBeneficiaryType] = useState('ALL')
  const [beneficiary, setBeneficiary] = useState(null)
  const [from, setFrom] = useState(startOfMonth)
  const [to, setTo] = useState(today)

  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [summary, setSummary] = useState({})
  const [loading, setLoading] = useState(false)

  const locationId = location?.id

  const fromError = !from ? 'Required' : undefined
  const toError = !to ? 'Required' : from && to < from ? 'Must be on or after From' : undefined
  const datesValid = !fromError && !toError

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

  // Beneficiary options depend on the chosen type.
  const searchBeneficiaries = useCallback(
    async (args) =>
      beneficiaryType === 'CORRESPONDENT'
        ? customerApi
            .listCorrespondents({ q: args.q || undefined, page: 0, size: 20 })
            .then((res) => res?.data?.items || [])
        : searchDealers(args),
    [beneficiaryType]
  )

  function onLocationChange(next) {
    setLocation(next)
    setCorrespondent(null)
  }

  function onBeneficiaryTypeChange(next) {
    setBeneficiaryType(next)
    setBeneficiary(null)
  }

  // ---------- load report ----------
  useEffect(() => {
    if (!datesValid) {
      setItems([])
      setTotal(0)
      setSummary({})
      return
    }
    let cancelled = false
    setLoading(true)
    communicationsApi
      .getCommissionsReport({
        locationId: locationId || undefined,
        from,
        to,
        correspondentId: correspondent?.id || undefined,
        beneficiaryType: beneficiaryType === 'ALL' ? undefined : beneficiaryType,
        beneficiaryId: beneficiary?.id || undefined,
        page: 0,
        size: PAGE_SIZE,
      })
      .then((res) => {
        if (cancelled) return
        const d = res?.data
        setItems(d?.items || [])
        setTotal(d?.totalItems ?? d?.items?.length ?? 0)
        setSummary(d?.summary || {})
      })
      .catch((e) => !cancelled && showToast('Could not load commission report', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [locationId, from, to, correspondent?.id, beneficiaryType, beneficiary?.id, datesValid, showToast])

  // ---------- derived figures ----------
  const rows = items.map((c, i) => ({ ...c, id: `${c.code}-${c.period}-${i}` }))
  const sum = (key) => rows.reduce((n, c) => n + (c[key] || 0), 0)

  // Prefer the API's summary when it carries numeric totals; otherwise sum the rows.
  const pick = (key, fallback) => (typeof summary?.[key] === 'number' ? summary[key] : fallback)
  const earned = pick('earned', sum('earned'))
  const paid = pick('paid', sum('paid'))
  const outstanding = pick('outstanding', earned - paid)

  const byAgent = Object.values(
    rows.reduce((acc, c) => {
      acc[c.code || c.agent] ||= { label: c.agent, outstanding: 0, periods: 0 }
      acc[c.code || c.agent].outstanding += c.outstanding || 0
      acc[c.code || c.agent].periods += 1
      return acc
    }, {})
  )
    .filter((a) => a.outstanding > 0)
    .sort((a, b) => b.outstanding - a.outstanding)

  const truncated = total > rows.length

  const columns = [
    { key: 'agent', label: 'Beneficiary', width: 210 },
    { key: 'code', label: 'Code', width: 110, mono: true },
    { key: 'region', label: 'Region', width: 180, render: (c) => c.region || '—' },
    { key: 'period', label: 'Period', width: 150 },
    { key: 'sales', label: 'Sales generated', width: 180, align: 'right', mono: true, render: (c) => money(c.sales || 0) },
    { key: 'earned', label: 'Commission earned', width: 190, align: 'right', mono: true, render: (c) => money(c.earned || 0) },
    {
      key: 'paid', label: 'Paid to date', width: 165, align: 'right', mono: true,
      render: (c) => (c.paid ? money(c.paid) : '—'),
    },
    {
      key: 'outstanding', label: 'Unpaid balance', width: 180, align: 'right', mono: true,
      render: (c) => (c.outstanding ? <span style={{ color: 'var(--danger)' }}>{money(c.outstanding)}</span> : money(0)),
    },
    {
      key: 'status', label: 'Status', width: 140,
      render: (c) => {
        const s = statusOf(c)
        return (
          <Badge tone={s === 'settled' ? 'success' : s === 'part' ? 'warning' : 'danger'}>
            {s === 'settled' ? 'Settled' : s === 'part' ? 'Part paid' : 'Unpaid'}
          </Badge>
        )
      },
    },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel]}
      title={leaf?.label || 'Comms. Report'}
      icon={leaf?.icon}
      description="Dealers and correspondents and the commission still owed to them for a chosen period, based on completed sales and the allocations run for that period."
      stats={[
        { label: 'Commission earned', value: moneyShort(earned) },
        { label: 'Paid to date', value: moneyShort(paid) },
        { label: 'Outstanding', value: moneyShort(outstanding), tone: 'negative', delta: `${byAgent.length} owed` },
        { label: 'Records', value: String(total), hint: truncated ? `Showing first ${rows.length}` : undefined },
      ]}
      columns={columns}
      rows={rows}
      totals={rows.length ? { agent: 'Total', earned: money(sum('earned')), paid: money(sum('paid')), outstanding: money(sum('outstanding')) } : undefined}
      tableTitle="Commission by beneficiary and period"
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
          <SearchableSelect
            label="Showroom"
            value={location}
            onChange={onLocationChange}
            fetcher={searchLocations}
            getOptionLabel={locationLabel}
            getOptionValue={byId}
            placeholder="All showrooms"
            width={200}
          />
          <SearchableSelect
            label="Correspondent"
            value={correspondent}
            onChange={setCorrespondent}
            fetcher={searchCorrespondents}
            getOptionLabel={byName}
            getOptionValue={byId}
            placeholder={location ? `In ${locationLabel(location)}` : 'All correspondents'}
            width={200}
          />
          <Input label="From *" type="date" value={from} onChange={(e) => setFrom(e.target.value)} error={fromError} />
          <Input label="To *" type="date" value={to} onChange={(e) => setTo(e.target.value)} error={toError} />
          <Segmented options={BENEFICIARY_TYPES} value={beneficiaryType} onChange={onBeneficiaryTypeChange} size="sm" />
          {beneficiaryType !== 'ALL' && (
            <SearchableSelect
              key={beneficiaryType} // fresh state when switching dealer / correspondent
              label={beneficiaryType === 'DEALER' ? 'Dealer' : 'Beneficiary correspondent'}
              value={beneficiary}
              onChange={setBeneficiary}
              fetcher={searchBeneficiaries}
              getOptionLabel={byName}
              getOptionValue={byId}
              placeholder={beneficiaryType === 'DEALER' ? 'All dealers' : 'All correspondents'}
              width={200}
            />
          )}
        </div>
      }
      emptyTitle={datesValid ? 'No commission records for this period' : 'Choose a date range'}
      emptyDescription={
        datesValid
          ? 'Run an allocation in Comms Allocator to generate commission for the period.'
          : 'Both From and To dates are required to generate the report.'
      }
      footnote="Commission is earned once an allocation run completes, and stays outstanding until paid. Amounts here reconcile to dealer commissions shown within operating expenses on the SCI Report."
    >
      {loading && <Loader label="Loading commission report…" />}

      {rows.length > 0 && (
        <Statement
          columns={['Outstanding']}
          sections={[
            {
              title: 'Unpaid balance by beneficiary',
              tone: 'negative',
              rows: byAgent.map((a) => ({
                label: a.label,
                note: `${a.periods} period${a.periods === 1 ? '' : 's'} with activity`,
                values: [money(a.outstanding)],
              })),
              subtotal: { label: 'Total outstanding', values: [money(outstanding)] },
            },
          ]}
          result={{
            label: 'Commission payable',
            note: `Owed to ${byAgent.length} beneficiar${byAgent.length === 1 ? 'y' : 'ies'} with an unsettled balance.`,
            values: [money(outstanding)],
            tone: 'negative',
          }}
        />
      )}
    </ReportShell>
  )
}