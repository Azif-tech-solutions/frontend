// SalesAnalytics.jsx — Cashier › Sales Analytics
// Sales grouped by one or two dimensions (showroom, cashier, sales rep,
// product…) over a period, optionally broken down by day / week / month and
// compared with an earlier period. Backed by GET /reports/sales/analytics.
import { useEffect, useMemo, useState } from 'react'
import Loader from '../../ds/components/core/Loader.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { useStore } from '../store.jsx'
import { fmt, money, moneyShort } from '../utils.js'
import { PERIOD_OPTIONS, periodRange, matchPeriod } from '../periods.js'
import ReportApi from '../../api/ReportApi.ts'

const reportApi = new ReportApi()

const DIMENSIONS = [
  { value: 'LOCATION', label: 'Showroom' },
  { value: 'CASHIER', label: 'Cashier' },
  { value: 'CORRESPONDENT', label: 'Sales rep (correspondent)' },
  { value: 'PRODUCT', label: 'Product' },
  { value: 'CATEGORY', label: 'Category' },
  { value: 'CUSTOMER', label: 'Customer' },
  { value: 'CUSTOMER_TYPE', label: 'Customer type' },
  { value: 'CHANNEL', label: 'Channel' },
]
const DIM_LABEL = Object.fromEntries(DIMENSIONS.map((d) => [d.value, d.label]))

const INTERVALS = [
  { value: 'NONE', label: 'Whole period' },
  { value: 'DAY', label: 'By day' },
  { value: 'WEEK', label: 'By week' },
  { value: 'MONTH', label: 'By month' },
]

const COMPARE = [
  { value: 'NONE', label: 'No comparison' },
  { value: 'PRIOR_PERIOD', label: 'Previous period' },
  { value: 'SAME_PERIOD_LAST_YEAR', label: 'Same period last year' },
]

const CUSTOMER_TYPE_LABEL = {
  NO_CREDIT_WALKIN: 'Walk-in (no credit)',
  ORDINARY_CUSTOMER: 'Ordinary customer',
  SPECIAL_CUSTOMER: 'Special customer',
  AUTHORISED_DEALER: 'Authorised dealer',
}

/** Readable name of one group cell: a referenced record, a label, or "none". */
function groupName(g) {
  if (!g) return '—'
  if (g.ref) return `${g.ref.name || g.ref.email || g.ref.code || '—'}${g.ref.code && g.ref.name ? ` · ${g.ref.code}` : ''}`
  if (g.key === 'NONE') return g.dimension === 'CORRESPONDENT' ? 'No sales rep' : 'None'
  if (g.dimension === 'CUSTOMER_TYPE') return CUSTOMER_TYPE_LABEL[g.key] || g.label || g.key
  return g.label || g.key || '—'
}

const pct = (v) => (v == null ? '—' : `${Number(v).toFixed(1)}%`)

export default function SalesAnalytics({ leaf, moduleLabel, parentLabel }) {
  const { showToast } = useStore()

  const initial = periodRange('month')
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)
  const [dim1, setDim1] = useState('LOCATION')
  const [dim2, setDim2] = useState('')
  const [interval, setIntervalKey] = useState('NONE')
  const [compare, setCompare] = useState('NONE')

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const toError = !to ? 'Required' : from && to < from ? 'Must be on or after From' : undefined
  const fromError = !from ? 'Required' : undefined
  const valid = !toError && !fromError

  const groupBy = useMemo(() => (dim2 && dim2 !== dim1 ? [dim1, dim2] : [dim1]), [dim1, dim2])

  useEffect(() => {
    if (!valid) return
    let cancelled = false
    reportApi
      .getSalesAnalytics({ from, to, groupBy, interval, compare, top: 100 })
      .then((res) => { if (!cancelled) setData(res?.data || null) })
      .catch((e) => !cancelled && showToast('Could not load sales analytics', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [from, to, groupBy, interval, compare, valid, showToast])

  const rows = (data?.rows || []).map((r, i) => ({ ...r, id: `${r.interval || ''}-${(r.group || []).map((g) => g.key).join('|')}-${i}` }))
  const totals = data?.totals
  const costVisible = !!data?.costVisible
  const comparing = compare !== 'NONE'

  const columns = [
    ...(interval !== 'NONE' ? [{ key: 'interval', label: INTERVALS.find((i) => i.value === interval)?.label.replace('By ', '') || 'Period', width: 120, mono: true, render: (r) => r.interval || '—' }] : []),
    ...groupBy.map((d, idx) => ({ key: `g${idx}`, label: DIM_LABEL[d], width: 220, render: (r) => groupName(r.group?.[idx]) })),
    { key: 'transactions', label: 'Sales', width: 90, align: 'right', mono: true, render: (r) => fmt(r.transactions) },
    { key: 'quantity', label: 'Units', width: 100, align: 'right', mono: true, render: (r) => fmt(r.quantity) },
    { key: 'gross', label: 'Gross', width: 140, align: 'right', mono: true, render: (r) => money(r.gross || 0) },
    { key: 'discounts', label: 'Discounts', width: 120, align: 'right', mono: true, render: (r) => (r.discounts ? money(r.discounts) : '—') },
    { key: 'net', label: 'Net sales', width: 150, align: 'right', mono: true, render: (r) => money(r.net || 0) },
    { key: 'vat', label: 'VAT', width: 120, align: 'right', mono: true, render: (r) => money(r.vat || 0) },
    ...(costVisible
      ? [
          { key: 'grossMargin', label: 'Gross margin', width: 150, align: 'right', mono: true, render: (r) => money(r.grossMargin || 0) },
          { key: 'grossMarginPct', label: 'Margin %', width: 100, align: 'right', mono: true, render: (r) => pct(r.grossMarginPct) },
        ]
      : []),
    { key: 'shareOfNetPct', label: 'Share of net', width: 120, align: 'right', mono: true, render: (r) => pct(r.shareOfNetPct) },
    ...(comparing
      ? [
          { key: 'cmpNet', label: 'Net (earlier)', width: 150, align: 'right', mono: true, render: (r) => (r.comparison ? money(r.comparison.net || 0) : '—') },
          {
            key: 'cmpChange', label: 'Change', width: 110, align: 'right', mono: true,
            render: (r) => {
              const c = r.comparison?.changePct
              if (c == null) return '—'
              return <span style={{ color: c >= 0 ? 'var(--success)' : 'var(--danger)' }}>{c >= 0 ? '+' : ''}{Number(c).toFixed(1)}%</span>
            },
          },
        ]
      : []),
  ]

  const totalRow = totals
    ? {
        [interval !== 'NONE' ? 'interval' : 'g0']: 'Total',
        transactions: fmt(totals.transactions),
        quantity: fmt(totals.quantity),
        gross: money(totals.gross || 0),
        discounts: totals.discounts ? money(totals.discounts) : '—',
        net: money(totals.net || 0),
        vat: money(totals.vat || 0),
        ...(costVisible ? { grossMargin: money(totals.grossMargin || 0), grossMarginPct: pct(totals.grossMarginPct) } : {}),
        shareOfNetPct: '100%',
      }
    : undefined

  const top = rows.length ? [...rows].sort((a, b) => (b.net || 0) - (a.net || 0))[0] : null

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel]}
      title={leaf?.label || 'Sales Analytics'}
      icon={leaf?.icon}
      description="Sales grouped the way you need — by showroom, cashier, sales rep, product, category, customer or channel — for any period, broken down by day, week or month, and compared with an earlier period."
      stats={[
        { label: 'Net sales', value: moneyShort(totals?.net || 0), hint: data?.period ? `${data.period.from} → ${data.period.to}` : undefined },
        { label: 'Sales', value: fmt(totals?.transactions || 0), hint: `${fmt(totals?.quantity || 0)} units` },
        costVisible
          ? { label: 'Gross margin', value: pct(totals?.grossMarginPct), hint: moneyShort(totals?.grossMargin || 0) }
          : { label: 'VAT', value: moneyShort(totals?.vat || 0) },
        { label: `Top ${DIM_LABEL[groupBy[0]].toLowerCase()}`, value: top ? groupName(top.group?.[0]).split(' · ')[0] : '—', hint: top ? moneyShort(top.net || 0) : undefined },
      ]}
      columns={columns}
      rows={rows}
      totals={rows.length ? totalRow : undefined}
      tableTitle={`Sales by ${groupBy.map((d) => DIM_LABEL[d].toLowerCase()).join(' and ')}`}
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
          <Select label="Group by" options={DIMENSIONS} value={dim1} onChange={(e) => setDim1(e?.target ? e.target.value : e)} style={{ width: 200 }} />
          <Select
            label="Then by"
            options={[{ value: '', label: '— nothing —' }, ...DIMENSIONS.filter((d) => d.value !== dim1)]}
            value={dim2}
            onChange={(e) => setDim2(e?.target ? e.target.value : e)}
            style={{ width: 200 }}
          />
          <Select label="Break down" options={INTERVALS} value={interval} onChange={(e) => setIntervalKey(e?.target ? e.target.value : e)} style={{ width: 150 }} />
          <Select label="Compare with" options={COMPARE} value={compare} onChange={(e) => setCompare(e?.target ? e.target.value : e)} style={{ width: 190 }} />
          <Segmented
            options={PERIOD_OPTIONS}
            value={matchPeriod(from, to)}
            onChange={(k) => { const r = periodRange(k); if (r) { setFrom(r.from); setTo(r.to) } }}
            size="sm"
          />
          <Input label="From *" type="date" value={from} onChange={(e) => setFrom(e.target.value)} error={fromError} />
          <Input label="To *" type="date" value={to} onChange={(e) => setTo(e.target.value)} error={toError} />
        </div>
      }
      emptyTitle={valid ? 'No sales in this period' : 'Choose a date range'}
      emptyDescription={valid ? 'Widen the date range or change the grouping.' : 'Both From and To are required.'}
      footnote={`Net sales are after discounts. ${costVisible ? 'Gross margin is net sales less cost of goods sold.' : 'Cost and margin columns are hidden because your role cannot see cost figures.'} "No sales rep" collects sales made to customers not linked to a correspondent.`}
    >
      {loading && <Loader label="Loading sales analytics…" />}
    </ReportShell>
  )
}
