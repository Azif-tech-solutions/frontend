// TradeReport.jsx — Factory › Trade › Trade Report (PRD 5.1.26)
// Every factory-to-factory trade offer and its outcome (GET /factory/trades).
// Offers are made under Trade Offer and answered under Pending Trades.
import { useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDate, fmtDateTime } from '../utils.js'
import FactoryApi from '../../api/FactoryApi.ts'
import { PAGE_SIZE, usePagedList, searchFactories, sentence, FORBIDDEN_EMPTY } from '../listing.js'

const factoryApi = new FactoryApi()
const fetchTrades = (q) => factoryApi.listTradeOffers(q)

const STATUSES = [
  { value: '', label: 'All' },
  { value: 'PENDING', label: 'Awaiting response' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'REJECTED', label: 'Rejected' },
]
const STATUS_TONE = { PENDING: 'warning', ACCEPTED: 'success', REJECTED: 'danger', EXPIRED: 'neutral', WITHDRAWN: 'neutral' }

/** How many trades each outcome has, for the stat tiles (one small request per status). */
function useStatusCounts(locationId) {
  const [counts, setCounts] = useState({})
  useEffect(() => {
    let cancelled = false
    Promise.all(
      ['PENDING', 'ACCEPTED', 'REJECTED'].map((status) =>
        factoryApi.listTradeOffers({ locationId, status, page: 0, size: 1 })
          .then((res) => [status, res?.data?.totalItems ?? 0])
          .catch(() => [status, null]),
      ),
    ).then((pairs) => { if (!cancelled) setCounts(Object.fromEntries(pairs)) })
    return () => { cancelled = true }
  }, [locationId])
  return counts
}

export default function TradeReport({ leaf, moduleLabel, parentLabel }) {
  const { activeFactory } = useStore()
  const [factory, setFactory] = useState(null)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  // Inside a factory the backend already limits the list to that factory.
  const locationId = activeFactory ? undefined : factory?.id

  const { data, items, loading, forbidden } = usePagedList(
    fetchTrades,
    { locationId, status, page, size: PAGE_SIZE },
    'Could not load trades',
  )
  const counts = useStatusCounts(locationId)
  const decided = (counts.ACCEPTED || 0) + (counts.REJECTED || 0)
  const acceptRate = decided ? Math.round(((counts.ACCEPTED || 0) / decided) * 100) : null

  const columns = [
    { key: 'ref', label: 'Reference', width: 100, mono: true },
    { key: 'offeredAt', label: 'Offered', width: 160, render: (t) => (t.offeredAt ? fmtDateTime(t.offeredAt) : '—') },
    { key: 'from', label: 'From factory', width: 180, render: (t) => t.fromLocation?.name || '—' },
    { key: 'to', label: 'To factory', width: 180, render: (t) => t.toLocation?.name || '—' },
    { key: 'material', label: 'Raw material', width: 220, render: (t) => `${t.stockItem?.name || '—'}${t.stockItem?.code ? ` · ${t.stockItem.code}` : ''}` },
    { key: 'quantity', label: 'Quantity', width: 110, align: 'right', mono: true, render: (t) => fmt(t.quantity) },
    { key: 'reason', label: 'Reason', width: 150, render: (t) => sentence(t.reason) },
    { key: 'expiresAt', label: 'Offer expires', width: 130, render: (t) => (t.expiresAt ? fmtDate(t.expiresAt) : '—') },
    { key: 'status', label: 'Outcome', width: 150, render: (t) => <Badge tone={STATUS_TONE[t.status] || 'neutral'}>{sentence(t.status)}</Badge> },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel].filter(Boolean)}
      title={leaf?.label || 'Trade Report'}
      icon={leaf?.icon || 'repeat'}
      description="Every inter-factory trade offer, who offered which raw material to whom, and how it was answered: an audit trail of material moving between factories."
      stats={[
        { label: 'Trades', value: fmt(data?.totalItems ?? 0), hint: status ? sentence(status) : 'all outcomes' },
        { label: 'Awaiting response', value: counts.PENDING == null ? '—' : fmt(counts.PENDING), tone: counts.PENDING ? 'warning' : undefined },
        { label: 'Accepted', value: counts.ACCEPTED == null ? '—' : fmt(counts.ACCEPTED), hint: acceptRate == null ? undefined : `${acceptRate}% of answered` },
        { label: 'Rejected', value: counts.REJECTED == null ? '—' : fmt(counts.REJECTED) },
      ]}
      columns={columns}
      rows={items}
      tableTitle="Trade offers"
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {!activeFactory && (
            <SearchableSelect label="Factory" value={factory} onChange={(v) => { setPage(0); setFactory(v) }} fetcher={searchFactories} getOptionLabel={(l) => l.name || l.code} getOptionValue={(l) => l.id} placeholder="All factories" width={200} />
          )}
          <Segmented options={STATUSES} value={status} onChange={(v) => { setPage(0); setStatus(v) }} size="sm" />
        </div>
      }
      {...(forbidden ? FORBIDDEN_EMPTY : { emptyTitle: 'No trades', emptyDescription: 'No trade offer matches these filters.' })}
      footnote="Offers are made under Factory › Trade › Trade Offer and answered under Pending Trades. An accepted offer moves the material from the offering factory to the receiving one."
    >
      {loading && <Loader label="Loading trades…" />}
    </ReportShell>
  )
}
