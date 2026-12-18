// StockMovementHistory.jsx — History › Stock Movement History (PRD 5.6.3)
// The long-range, all-locations stock ledger (GET /history/stock-movements).
// Every transaction that changed a product's stock, in or out.
import { useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { fmt, fmtDate, money } from '../utils.js'
import HistoryApi from '../../api/HistoryApi.ts'
import {
  PAGE_SIZE, usePagedList, useDebounced, searchLocations, searchStockItems, searchMembers,
  sentence, FORBIDDEN_EMPTY,
} from '../listing.js'

const historyApi = new HistoryApi()
const fetchMovements = (q) => historyApi.getStockMovementHistory(q)

const DIRECTIONS = [
  { value: '', label: 'In and out' },
  { value: 'IN', label: 'In' },
  { value: 'OUT', label: 'Out' },
]
const ITEM_TYPES = [
  { value: '', label: 'Any item type' },
  { value: 'FINISHED_PRODUCT', label: 'Finished product' },
  { value: 'RAW_MATERIAL', label: 'Raw material' },
]
const val = (e) => (e?.target ? e.target.value : e)
const isIn = (d) => String(d || '').toUpperCase() === 'IN'

export default function StockMovementHistory({ leaf, moduleLabel, parentLabel }) {
  const [search, setSearch] = useState('')
  const [product, setProduct] = useState(null)
  const [location, setLocation] = useState(null)
  const [recordedBy, setRecordedBy] = useState(null)
  const [itemType, setItemType] = useState('')
  const [direction, setDirection] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(0)
  const q = useDebounced(search.trim())
  const dateError = from && to && to < from ? 'Must be on or after From' : undefined

  const { data, items, summary: s, loading, forbidden } = usePagedList(
    fetchMovements,
    {
      q, stockItemId: product?.id, locationId: location?.id, recordedBy: recordedBy?.id, itemType, direction,
      from: dateError ? undefined : from, to: dateError ? undefined : to, page, size: PAGE_SIZE,
    },
    'Could not load stock movements',
  )
  const reset = (fn) => (v) => { setPage(0); fn(v) }

  const columns = [
    { key: 'date', label: 'Date', width: 120, render: (r) => (r.date ? fmtDate(r.date) : '—') },
    { key: 'ref', label: 'Reference', width: 130, mono: true },
    { key: 'product', label: 'Product', width: 240, render: (r) => `${r.product?.name || '—'}${r.product?.code ? ` · ${r.product.code}` : ''}` },
    { key: 'location', label: 'Location', width: 170, render: (r) => r.location?.name || '—' },
    { key: 'source', label: 'Transaction', width: 180, render: (r) => r.source || sentence(r.sourceType) || '—' },
    { key: 'direction', label: 'Direction', width: 100, render: (r) => <Badge tone={isIn(r.direction) ? 'success' : 'danger'}>{isIn(r.direction) ? 'In' : 'Out'}</Badge> },
    {
      key: 'quantity', label: 'Quantity', width: 120, align: 'right', mono: true, render: (r) => (
        <span style={{ color: isIn(r.direction) ? 'var(--success)' : 'var(--danger)' }}>{isIn(r.direction) ? '+' : '−'}{fmt(Math.abs(Number(r.quantity) || 0))}</span>
      ),
    },
    { key: 'unitCost', label: 'Unit cost', width: 120, align: 'right', mono: true, render: (r) => (r.unitCost ? money(r.unitCost) : '—') },
    { key: 'value', label: 'Value', width: 130, align: 'right', mono: true, render: (r) => (r.value ? money(r.value) : '—') },
    { key: 'recordedBy', label: 'Recorded by', width: 150, render: (r) => r.recordedBy?.name || '—' },
    { key: 'remark', label: 'Remark', width: 200, render: (r) => r.remark || '—' },
  ]

  const stats = [{ label: 'Movements', value: fmt(data?.totalItems ?? 0) }]
  if (s.quantityIn != null) stats.push({ label: 'Units in', value: fmt(s.quantityIn) })
  if (s.quantityOut != null) stats.push({ label: 'Units out', value: fmt(s.quantityOut) })
  if (s.netQuantity != null) stats.push({ label: 'Net change', value: fmt(s.netQuantity) })

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel].filter(Boolean)}
      title={leaf?.label || 'Stock Movement History'}
      icon={leaf?.icon || 'arrow-left-right'}
      description="Every transaction that has changed a product's stock level, in or out, across factories and showrooms: a long-range audit trail of inventory change."
      stats={stats}
      columns={columns}
      rows={items.map((r, i) => ({ ...r, id: `${r.ref}-${r.product?.id || ''}-${i}` }))}
      tableTitle="Stock movements"
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Input label="Search" placeholder="Reference or product" value={search} onChange={(e) => { setPage(0); setSearch(e.target.value) }} />
            <SearchableSelect label="Product" value={product} onChange={reset(setProduct)} fetcher={searchStockItems} getOptionLabel={(i) => i.label} getOptionValue={(i) => i.id} placeholder="All products" width={230} />
            <SearchableSelect label="Location" value={location} onChange={reset(setLocation)} fetcher={searchLocations} getOptionLabel={(l) => l.label || l.name} getOptionValue={(l) => l.id} placeholder="All locations" width={200} />
            <SearchableSelect label="Recorded by" value={recordedBy} onChange={reset(setRecordedBy)} fetcher={searchMembers} getOptionLabel={(m) => m.label} getOptionValue={(m) => m.id} placeholder="Anyone" width={180} />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Select label="Item type" options={ITEM_TYPES} value={itemType} onChange={(e) => { setPage(0); setItemType(val(e)) }} />
            <Input label="From" type="date" value={from} onChange={(e) => { setPage(0); setFrom(e.target.value) }} />
            <Input label="To" type="date" value={to} onChange={(e) => { setPage(0); setTo(e.target.value) }} error={dateError} />
            <Segmented options={DIRECTIONS} value={direction} onChange={reset(setDirection)} size="sm" />
          </div>
        </div>
      }
      {...(forbidden ? FORBIDDEN_EMPTY : { emptyTitle: 'No movements', emptyDescription: 'No stock moved for these filters.' })}
      footnote="Unit cost and value are blank for users without permission to see factory costing."
    >
      {loading && <Loader label="Loading stock movements…" />}
    </ReportShell>
  )
}
