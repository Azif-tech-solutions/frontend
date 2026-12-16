// import { Badge } from '../../ds/components/core/Badge.jsx'
// import { ReportShell } from '../shells/ReportShell.jsx'
// import { showrooms, outsourcePartners } from '../sampleShowroom.js'
// import { outsourceRecords } from '../sampleOthers.js'
// import { fmt, money, moneyShort } from '../utils.js'

// const STATUS_TONE = { 'In stock': 'success', 'Sold out': 'neutral', Suspended: 'warning' }

// export default function OutsourceStockReport({ leaf, moduleLabel, parentLabel }) {
//   const rows = outsourceRecords.map((r) => ({
//     ...r,
//     remaining: r.qty - r.sold,
//     cost: r.qty * r.unitCost,
//     revenue: r.sold * r.price,
//     margin: r.sold * (r.price - r.unitCost),
//     sellThrough: (r.sold / r.qty) * 100,
//   }))

//   const cost = rows.reduce((n, r) => n + r.cost, 0)
//   const revenue = rows.reduce((n, r) => n + r.revenue, 0)
//   const margin = rows.reduce((n, r) => n + r.margin, 0)
//   const unsold = rows.reduce((n, r) => n + r.remaining, 0)

//   const columns = [
//     { key: 'date', label: 'Received', width: 135 },
//     { key: 'ref', label: 'Reference', width: 115, mono: true },
//     { key: 'product', label: 'Product', width: 250 },
//     { key: 'vendor', label: 'External vendor', width: 210 },
//     { key: 'showroom', label: 'Showroom', width: 180 },
//     { key: 'qty', label: 'Qty sourced', width: 140, align: 'right', mono: true, render: (r) => fmt(r.qty) },
//     { key: 'sold', label: 'Qty sold', width: 125, align: 'right', mono: true, render: (r) => fmt(r.sold) },
//     {
//       key: 'remaining', label: 'Remaining', width: 130, align: 'right', mono: true,
//       render: (r) => (r.remaining ? fmt(r.remaining) : <span style={{ color: 'var(--text-subtle)' }}>—</span>),
//     },
//     {
//       key: 'sellThrough', label: 'Sell-through', width: 145, align: 'right', mono: true,
//       render: (r) => `${r.sellThrough.toFixed(0)}%`,
//     },
//     { key: 'unitCost', label: 'Unit cost', width: 150, align: 'right', mono: true, render: (r) => money(r.unitCost) },
//     { key: 'price', label: 'Selling price', width: 155, align: 'right', mono: true, render: (r) => money(r.price) },
//     { key: 'margin', label: 'Margin realised', width: 180, align: 'right', mono: true, render: (r) => money(r.margin) },
//     {
//       key: 'status', label: 'Status', width: 140,
//       render: (r) => <Badge tone={STATUS_TONE[r.status] || 'neutral'}>{r.status}</Badge>,
//     },
//   ]

//   return (
//     <ReportShell
//       wide
//       crumbs={[moduleLabel, parentLabel]}
//       title={leaf?.label || 'Out-Source Stock Report'}
//       icon={leaf?.icon}
//       description="Goods the company sources from external vendors rather than manufacturing — what was received, how much has sold, and the margin realised on each line."
//       filters={[
//         { key: 'vendor', label: 'External vendor', type: 'select', options: outsourcePartners },
//         { key: 'showroom', label: 'Showroom', type: 'select', options: showrooms },
//         { key: 'status', label: 'Status', type: 'select', options: Object.keys(STATUS_TONE).map((s) => ({ value: s, label: s })) },
//         { key: 'from', label: 'Date from', type: 'date' },
//         { key: 'to', label: 'Date to', type: 'date' },
//       ]}
//       stats={[
//         { label: 'Cost of goods sourced', value: moneyShort(cost) },
//         { label: 'Revenue realised', value: moneyShort(revenue) },
//         { label: 'Margin realised', value: moneyShort(margin), tone: 'positive', delta: `${((margin / revenue) * 100).toFixed(1)}% of revenue` },
//         { label: 'Units unsold', value: fmt(unsold), hint: 'Still held in stock' },
//       ]}
//       columns={columns}
//       rows={rows}
//       totals={{ date: 'Total', qty: fmt(rows.reduce((n, r) => n + r.qty, 0)), sold: fmt(rows.reduce((n, r) => n + r.sold, 0)), remaining: fmt(unsold), margin: money(margin) }}
//       tableTitle="Externally sourced goods"
//       emptyTitle="No outsourced stock in this period"
//       emptyDescription="Widen the date range or change the vendor filter, then generate again."
//       footnote="Only company-registered outsourced products appear here. Sell-through shows how much of each consignment has moved; suspended lines are held back from sale and will show no further movement until resumed."
//     />
//   )
// }
import { useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { fmt, money, moneyShort } from '../utils.js'
import { useStore } from '../store.jsx'
import ShowroomApi from '../../api/ShowroomApi.js'
import FactoryApi from '../../api/FactoryApi.js' // listManufacturers
import ReportsApi from '../../api/ReportApi.js' // getOutSourceStockReport

const showroomApi = new ShowroomApi()
const factoryApi = new FactoryApi()
const reportsApi = new ReportsApi()

const STATUS_TONE = { 'In stock': 'success', 'Sold out': 'neutral', Suspended: 'warning' }

// Adjust to match the backend's actual status strings
const STATUS_FILTERS = [
  { value: 'ALL', label: 'All' },
  ...Object.keys(STATUS_TONE).map((s) => ({ value: s, label: s })),
]

const fmtDate = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

// ---------- fetchers ----------
// Defined outside the component so the references are stable
// (SearchableSelect refetches whenever `fetcher` changes).
const searchLocations = async ({ q }) => {
  const res = await showroomApi.lookupPickerWithAreas({ q: q || undefined })
  return res?.data || []
}

// listManufacturers has no search param, so it returns everything and we filter here.
const searchVendors = async ({ q }) => {
  const res = await factoryApi.listManufacturers()
  const all = res?.data || []
  const needle = (q || '').toLowerCase()
  return needle
    ? all.filter((m) => `${m.name} ${m.manufacturerCode}`.toLowerCase().includes(needle))
    : all
}

const locationLabel = (l) => l.label || l.name
const locationValue = (l) => l.id
const vendorLabel = (m) => m.name
const vendorValue = (m) => m.id

export default function OutsourceStockReport({ leaf, moduleLabel, parentLabel }) {
  const { showToast } = useStore()

  const [vendor, setVendor] = useState(null)
  const [location, setLocation] = useState(null)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const [data, setData] = useState([])
  const [costVisible, setCostVisible] = useState(true)
  const [loading, setLoading] = useState(false)

  // dates are optional here, but a range must be valid when both are set
  const toError = from && to && to < from ? 'Must be on or after From' : undefined

  useEffect(() => {
    if (toError) return
    let cancelled = false
    setLoading(true)
    reportsApi
      .getOutSourceStockReport({
        manufacturerId: vendor?.id || undefined,
        locationId: location?.id || undefined,
        from: from || undefined,
        to: to || undefined,
      })
      .then((res) => {
        if (cancelled) return
        setData(res?.data?.rows || [])
        setCostVisible(res?.data?.costVisible !== false)
      })
      .catch((e) => !cancelled && showToast('Could not load out-source stock report', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [vendor?.id, location?.id, from, to, toError, showToast])

  // The API has no status param, so status is filtered on the loaded rows.
  const rows = data
    .filter((r) => statusFilter === 'ALL' || r.status === statusFilter)
    .map((r, i) => ({
      ...r,
      id: `${r.ref}-${i}`,
      productName: r.product?.name || '—',
      vendorName: r.vendor?.name || '—',
      showroomName: r.showroom?.name || '—',
      cost: (r.qtySourced || 0) * (r.unitCost || 0),
    }))

  const sum = (key) => rows.reduce((n, r) => n + (r[key] || 0), 0)
  const sourced = sum('qtySourced')
  const sold = sum('qtySold')
  const unsold = sum('remaining')
  const cost = sum('cost')
  const margin = sum('marginRealised')
  const revenue = rows.reduce((n, r) => n + (r.qtySold || 0) * (r.sellingPrice || 0), 0)

  const columns = [
    { key: 'date', label: 'Received', width: 135, render: (r) => fmtDate(r.date) },
    { key: 'ref', label: 'Reference', width: 115, mono: true },
    { key: 'productName', label: 'Product', width: 250 },
    { key: 'vendorName', label: 'External vendor', width: 210 },
    { key: 'showroomName', label: 'Showroom', width: 180 },
    { key: 'qtySourced', label: 'Qty sourced', width: 140, align: 'right', mono: true, render: (r) => fmt(r.qtySourced) },
    { key: 'qtySold', label: 'Qty sold', width: 125, align: 'right', mono: true, render: (r) => fmt(r.qtySold) },
    {
      key: 'remaining', label: 'Remaining', width: 130, align: 'right', mono: true,
      render: (r) => (r.remaining ? fmt(r.remaining) : <span style={{ color: 'var(--text-subtle)' }}>—</span>),
    },
    // NOTE: if the API returns sellThroughPct as a fraction (0.75) rather than a percent (75), multiply by 100
    {
      key: 'sellThroughPct', label: 'Sell-through', width: 145, align: 'right', mono: true,
      render: (r) => `${Number(r.sellThroughPct || 0).toFixed(0)}%`,
    },
    // Cost and margin columns are dropped when the user isn't allowed to see cost.
    ...(costVisible
      ? [{ key: 'unitCost', label: 'Unit cost', width: 150, align: 'right', mono: true, render: (r) => money(r.unitCost || 0) }]
      : []),
    { key: 'sellingPrice', label: 'Selling price', width: 155, align: 'right', mono: true, render: (r) => money(r.sellingPrice || 0) },
    ...(costVisible
      ? [{ key: 'marginRealised', label: 'Margin realised', width: 180, align: 'right', mono: true, render: (r) => money(r.marginRealised || 0) }]
      : []),
    {
      key: 'status', label: 'Status', width: 140,
      render: (r) => <Badge tone={STATUS_TONE[r.status] || 'neutral'}>{r.status}</Badge>,
    },
  ]

  const stats = costVisible
    ? [
        { label: 'Cost of goods sourced', value: moneyShort(cost) },
        { label: 'Revenue realised', value: moneyShort(revenue) },
        {
          label: 'Margin realised', value: moneyShort(margin), tone: 'positive',
          delta: revenue ? `${((margin / revenue) * 100).toFixed(1)}% of revenue` : undefined,
        },
        { label: 'Units unsold', value: fmt(unsold), hint: 'Still held in stock' },
      ]
    : [
        { label: 'Units sourced', value: fmt(sourced) },
        { label: 'Units sold', value: fmt(sold) },
        { label: 'Revenue realised', value: moneyShort(revenue) },
        { label: 'Units unsold', value: fmt(unsold), hint: 'Still held in stock' },
      ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel]}
      title={leaf?.label || 'Out-Source Stock Report'}
      icon={leaf?.icon}
      description="Goods the company sources from external vendors rather than manufacturing — what was received, how much has sold, and the margin realised on each line."
      stats={stats}
      columns={columns}
      rows={rows}
      totals={
        rows.length
          ? {
              date: 'Total',
              qtySourced: fmt(sourced),
              qtySold: fmt(sold),
              remaining: fmt(unsold),
              ...(costVisible ? { marginRealised: money(margin) } : {}),
            }
          : undefined
      }
      tableTitle="Externally sourced goods"
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
          <SearchableSelect
            label="External vendor"
            value={vendor}
            onChange={setVendor}
            fetcher={searchVendors}
            getOptionLabel={vendorLabel}
            getOptionValue={vendorValue}
            placeholder="All vendors"
            width={210}
          />
          <SearchableSelect
            label="Showroom"
            value={location}
            onChange={setLocation}
            fetcher={searchLocations}
            getOptionLabel={locationLabel}
            getOptionValue={locationValue}
            placeholder="All showrooms"
            width={210}
          />
          <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} error={toError} />
          <Segmented options={STATUS_FILTERS} value={statusFilter} onChange={setStatusFilter} size="sm" />
        </div>
      }
      emptyTitle="No outsourced stock in this period"
      emptyDescription="Widen the date range or change the vendor filter."
      footnote="Only company-registered outsourced products appear here. Sell-through shows how much of each consignment has moved; suspended lines are held back from sale and will show no further movement until resumed."
    >
      {loading && <Loader label="Loading out-source stock…" />}
    </ReportShell>
  )
}