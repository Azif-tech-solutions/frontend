// ScanAndLabel.jsx — Barcode › Scan & Label (PRD 5.11)
// Scan: resolve a code (POST /barcode/scan, context LOOKUP), with the scan log
//   (GET /barcode/scan-events) and codes that keep failing to match.
// Labels: pick items (GET /barcode/labels/items), set copies, and create a
//   print run (POST /barcode/labels/runs) that downloads as PDF or Zebra ZPL.
//   Click an item to see, generate, assign or retire its codes.
// Runs: print-run history, each downloadable again.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Checkbox } from '../../ds/components/forms/Checkbox.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import { ReportTable } from '../../ds/components/data/ReportTable.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { Panel, MetaRow, Callout } from '../shells/Page.jsx'
import { CodeMark } from './CodeArt.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDateTime, money } from '../utils.js'
import { saveBlob } from '../download.js'
import BarcodeApi from '../../api/BarcodeApi.ts'
import {
  PAGE_SIZE, usePagedList, useDebounced, searchLocations, searchShowrooms, sentence, FORBIDDEN_EMPTY,
} from '../listing.js'

const barcodeApi = new BarcodeApi()
const fetchScans = (q) => barcodeApi.listScanEvents(q)
const fetchLabelItems = (q) => barcodeApi.listLabelItems(q)
const fetchRuns = (q) => barcodeApi.listLabelRuns(q)

const TABS = [
  { value: 'scan', label: 'Scan', icon: 'scan-line' },
  { value: 'labels', label: 'Generate labels', icon: 'qr-code' },
  { value: 'runs', label: 'Print runs', icon: 'printer' },
]
const OUTCOME_TONE = { MATCHED: 'success', NOT_RECOGNISED: 'danger', BLOCKED: 'warning', MISREAD: 'danger' }
const OUTCOMES = [
  { value: '', label: 'All' },
  { value: 'MATCHED', label: 'Matched' },
  { value: 'NOT_RECOGNISED', label: 'Not recognised' },
  { value: 'BLOCKED', label: 'Blocked' },
  { value: 'MISREAD', label: 'Misread' },
]
const KINDS = [
  { value: '', label: 'Any kind' },
  { value: 'FINISHED_PRODUCT', label: 'Finished product' },
  { value: 'RAW_MATERIAL', label: 'Raw material' },
  { value: 'OUTSOURCED', label: 'Outsourced product' },
]
const KIND_TONE = { FINISHED_PRODUCT: 'brand', RAW_MATERIAL: 'neutral', OUTSOURCED: 'warning', RECIPE: 'info' }
const SIZES = [
  { value: '40x25', label: '40 × 25 mm — small product' },
  { value: '58x40', label: '58 × 40 mm — standard' },
  { value: '100x50', label: '100 × 50 mm — carton' },
  { value: 'A4_24', label: 'A4 sheet — 24 per page' },
]
const SYMBOLOGIES = [
  { value: 'EAN_13', label: 'EAN-13' },
  { value: 'EAN_8', label: 'EAN-8' },
  { value: 'UPC_A', label: 'UPC-A' },
  { value: 'CODE_128', label: 'Code 128' },
  { value: 'QR', label: 'QR' },
]
const MAX_LABELS = 5000
const val = (e) => (e?.target ? e.target.value : e)
const outcomeLabel = (o) => sentence(o)

/* ── Scan tab ────────────────────────────────────────────────────────── */

function ScanBox() {
  const { showToast } = useStore()
  const [code, setCode] = useState('')
  const [location, setLocation] = useState(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const inputRef = useRef(null)

  async function scan(e) {
    e?.preventDefault()
    const c = code.trim()
    if (!c) return
    setBusy(true)
    try {
      const res = await barcodeApi.scan({ code: c, context: 'LOOKUP', inputMethod: 'SCANNER', locationId: location?.id })
      setResult(res?.data || null)
      setCode('')
    } catch (err) {
      showToast('Scan failed', err.message, true)
    } finally {
      setBusy(false)
      inputRef.current?.focus?.()
    }
  }

  const item = result?.item
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 20, alignItems: 'start' }}>
      <Panel title="Scan a code" description="Use a handheld scanner (it types the code and presses Enter), or key the value in by hand.">
        <form onSubmit={scan} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Input ref={inputRef} label="Code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Scan or type a barcode / QR value" autoFocus />
          <SearchableSelect label="Show stock at" value={location} onChange={setLocation} fetcher={searchLocations} getOptionLabel={(l) => l.label || l.name} getOptionValue={(l) => l.id} placeholder="No location (price only)" />
          <div><Button type="submit" iconLeft="scan-line" disabled={busy || !code.trim()}>{busy ? 'Looking up…' : 'Look up'}</Button></div>
        </form>
      </Panel>
      <Panel title={result ? outcomeLabel(result.outcome) : 'Waiting for a scan'}>
        {!result ? (
          <div style={{ color: 'var(--text-muted)' }}>Scan a product to see what it resolves to. Looking a code up changes nothing; it is only recorded in the scan log.</div>
        ) : result.outcome === 'MATCHED' && item ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <CodeMark value={result.code} symbology={item.symbology} />
            <MetaRow label="Item" value={`${item.stockItem?.name || '—'}${item.stockItem?.code ? ` · ${item.stockItem.code}` : ''}`} />
            <MetaRow label="Unit" value={`${item.unit}${result.packQuantity ? ` · pack of ${fmt(result.packQuantity)}${result.packLabel ? ` (${result.packLabel})` : ''}` : ''}`} />
            {item.category && <MetaRow label="Category" value={item.category} />}
            <MetaRow label="Status" value={<Badge tone={item.status === 'ACTIVE' ? 'success' : 'warning'}>{sentence(item.status)}</Badge>} />
            {result.price && <MetaRow label="Price" value={`${money(result.price.unitPrice)} (${sentence(result.price.basis)})`} mono />}
            {result.stock && <MetaRow label={`On hand · ${result.stock.location?.name || ''}`} value={`${fmt(result.stock.onHand)} (${fmt(result.stock.available)} available)`} mono />}
          </div>
        ) : (
          <Callout tone={result.outcome === 'BLOCKED' ? 'warning' : 'danger'} title={result.code}>
            {result.message || result.blockReason || 'This code does not match a registered item.'}
            {result.canRegister && ' Assign it to an item from the Generate labels tab (click the item, then “Assign a code”).'}
          </Callout>
        )}
      </Panel>
    </div>
  )
}

function ScanTab({ shell }) {
  const [outcome, setOutcome] = useState('')
  const [location, setLocation] = useState(null)
  const [codeQuery, setCodeQuery] = useState('')
  const [page, setPage] = useState(0)
  const [unrecognised, setUnrecognised] = useState([])
  const code = useDebounced(codeQuery.trim())

  const { data, items, summary: s, loading, forbidden } = usePagedList(
    fetchScans,
    { outcome, locationId: location?.id, code, page, size: PAGE_SIZE },
    'Could not load the scan log',
  )

  useEffect(() => {
    let cancelled = false
    barcodeApi.listUnrecognised().then((res) => { if (!cancelled) setUnrecognised(res?.data || []) }).catch(() => {})
    return () => { cancelled = true }
  }, [])

  const columns = [
    { key: 'time', label: 'Time', width: 160, render: (r) => fmtDateTime(r.time) },
    { key: 'code', label: 'Code scanned', width: 180, mono: true },
    { key: 'result', label: 'Result', width: 150, render: (r) => <Badge tone={OUTCOME_TONE[r.result] || 'neutral'}>{outcomeLabel(r.result)}</Badge> },
    { key: 'resolvedTo', label: 'Resolved to', width: 240, render: (r) => r.resolvedTo || '—' },
    { key: 'scannedIn', label: 'Scanned in', width: 160, render: (r) => sentence(r.scannedIn) },
    { key: 'location', label: 'Location', width: 160, render: (r) => r.location?.name || '—' },
    { key: 'scannedBy', label: 'Scanned by', width: 150, render: (r) => r.scannedBy?.name || '—' },
    { key: 'note', label: 'Note', width: 200, render: (r) => r.note || '—' },
  ]

  return (
    <ReportShell
      {...shell}
      stats={[
        { label: 'Scans', value: fmt(s.scans ?? data?.totalItems ?? 0) },
        { label: 'Match rate', value: `${s.matchRate ?? 0}%` },
        { label: 'Not recognised', value: fmt(s.notRecognised ?? 0), tone: s.notRecognised ? 'negative' : undefined },
        { label: 'Blocked / misread', value: fmt((s.blocked ?? 0) + (s.misread ?? 0)) },
      ]}
      columns={columns}
      rows={items.map((r, i) => ({ ...r, id: `${r.time}-${r.code}-${i}` }))}
      tableTitle="Scan log"
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Input label="Code" placeholder="Search the log" value={codeQuery} onChange={(e) => { setPage(0); setCodeQuery(e.target.value) }} />
          <SearchableSelect label="Location" value={location} onChange={(v) => { setPage(0); setLocation(v) }} fetcher={searchLocations} getOptionLabel={(l) => l.label || l.name} getOptionValue={(l) => l.id} placeholder="All locations" width={190} />
          <Segmented options={OUTCOMES} value={outcome} onChange={(v) => { setPage(0); setOutcome(v) }} size="sm" />
        </div>
      }
      {...(forbidden ? FORBIDDEN_EMPTY : { emptyTitle: 'No scans yet', emptyDescription: 'Scans from every scan-enabled screen appear here. Without the scan-log permission you only see your own.' })}
    >
      <ScanBox />
      {unrecognised.length > 0 && (
        <Panel title="Codes that keep failing" description="Scanned more than once without matching anything: candidates to register." padding={0}>
          <ReportTable
            columns={[
              { key: 'code', label: 'Code', width: 200, mono: true },
              { key: 'count', label: 'Times scanned', width: 130, align: 'right', mono: true, render: (r) => fmt(r.count) },
              { key: 'firstSeen', label: 'First seen', width: 160, render: (r) => fmtDateTime(r.firstSeen) },
              { key: 'lastSeen', label: 'Last seen', width: 160, render: (r) => fmtDateTime(r.lastSeen) },
              { key: 'contexts', label: 'Scanned in', width: 240, render: (r) => (r.contexts || []).map(sentence).join(', ') },
            ]}
            rows={unrecognised}
            rowKey={(r) => r.code}
            stickyHeader={false}
            style={{ border: 'none', borderRadius: 0 }}
          />
        </Panel>
      )}
      {loading && <Loader label="Loading scan log…" />}
    </ReportShell>
  )
}

/* ── Item codes dialog ───────────────────────────────────────────────── */

function CodesDialog({ item, onClose, onChanged }) {
  const { showToast } = useStore()
  const [codes, setCodes] = useState(null)
  const [mode, setMode] = useState(null) // assign | retire
  const [busy, setBusy] = useState(false)
  const [newCode, setNewCode] = useState('')
  const [symbology, setSymbology] = useState('EAN_13')
  const [source, setSource] = useState('MANUFACTURER')
  const [isPrimary, setIsPrimary] = useState(false)
  const [packQuantity, setPackQuantity] = useState('')
  const [packLabel, setPackLabel] = useState('')
  const [retiring, setRetiring] = useState(null)
  const [reason, setReason] = useState('')
  const id = item.stockItem?.id

  const load = useCallback(() => {
    return barcodeApi.listItemCodes(id)
      .then((res) => setCodes(res?.data || []))
      .catch((e) => { showToast('Could not load codes', e.message, true); setCodes([]) })
  }, [id, showToast])

  useEffect(() => {
    let cancelled = false
    barcodeApi.listItemCodes(id)
      .then((res) => { if (!cancelled) setCodes(res?.data || []) })
      .catch((e) => { if (!cancelled) { showToast('Could not load codes', e.message, true); setCodes([]) } })
    return () => { cancelled = true }
  }, [id, showToast])

  async function run(fn, done) {
    setBusy(true)
    try {
      await fn()
      showToast(done, item.name)
      setMode(null)
      await load()
      onChanged()
    } catch (e) {
      showToast('Could not update codes', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  const live = (codes || []).filter((c) => c.status !== 'RETIRED')
  const hasPrimary = live.some((c) => (c.primary ?? c.isPrimary))

  return (
    <Dialog
      open
      width={760}
      title={`Codes — ${item.name}`}
      description={`${item.code} · ${sentence(item.kind)} · ${item.unit}`}
      onClose={() => !busy && onClose()}
      footer={
        mode === 'assign' ? (
          <>
            <Button variant="secondary" onClick={() => setMode(null)} disabled={busy}>Back</Button>
            <Button
              disabled={busy || !newCode.trim()}
              onClick={() => run(() => barcodeApi.assignItemCode(id, {
                code: newCode.trim(), symbology, source, primary: isPrimary,
                packQuantity: packQuantity ? Number(packQuantity) : undefined, packLabel: packLabel.trim() || undefined,
              }), 'Code assigned')}
            >
              {busy ? 'Saving…' : 'Assign code'}
            </Button>
          </>
        ) : mode === 'retire' ? (
          <>
            <Button variant="secondary" onClick={() => setMode(null)} disabled={busy}>Back</Button>
            <Button disabled={busy || !reason.trim()} onClick={() => run(() => barcodeApi.retireItemCode(id, retiring.id, reason.trim()), 'Code retired')}>
              {busy ? 'Retiring…' : 'Retire code'}
            </Button>
          </>
        ) : (
          <>
            {!hasPrimary && <Button variant="secondary" iconLeft="sparkles" disabled={busy} onClick={() => run(() => barcodeApi.generateItemCode(id), 'Code generated')}>Generate a code</Button>}
            <Button variant="secondary" iconLeft="plus" disabled={busy} onClick={() => { setNewCode(''); setIsPrimary(!hasPrimary); setMode('assign') }}>Assign a code</Button>
            <Button variant="secondary" onClick={onClose} disabled={busy}>Close</Button>
          </>
        )
      }
    >
      {codes == null ? (
        <Loader label="Loading codes…" />
      ) : mode === 'assign' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Input label="Code *" value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="As printed by the manufacturer" />
          <Select label="Symbology" options={SYMBOLOGIES} value={symbology} onChange={(e) => setSymbology(val(e))} />
          <Select label="Source" options={[{ value: 'MANUFACTURER', label: 'Manufacturer' }, { value: 'MANUAL', label: 'Manual' }]} value={source} onChange={(e) => setSource(val(e))} />
          <Input label="Pack quantity" type="number" value={packQuantity} onChange={(e) => setPackQuantity(e.target.value)} placeholder="Leave blank for a single unit" />
          <Input label="Pack label" value={packLabel} onChange={(e) => setPackLabel(e.target.value)} placeholder="e.g. Carton of 12" />
          <div style={{ alignSelf: 'end' }}><Checkbox label="Primary code" checked={isPrimary} onChange={setIsPrimary} disabled={!hasPrimary} /></div>
          <div style={{ gridColumn: '1 / -1', font: 'var(--type-caption)', color: 'var(--text-muted)' }}>
            A code belongs to one item forever: retired codes are never reused. EAN and UPC codes must have a correct check digit.
          </div>
        </div>
      ) : mode === 'retire' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Callout tone="warning" title={`Retire ${retiring.code}?`}>It stops resolving at once and can never be assigned again.{(retiring.primary ?? retiring.isPrimary) ? ' Assign a new primary code first.' : ''}</Callout>
          <Input label="Reason *" value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
      ) : codes.length === 0 ? (
        <div style={{ color: 'var(--text-muted)' }}>This item has no code yet. Generate one, or assign the manufacturer's code.</div>
      ) : (
        <ReportTable
          columns={[
            { key: 'mark', label: '', width: 130, render: (c) => <CodeMark value={c.code} symbology={c.symbology} height={30} width={110} size={36} /> },
            { key: 'code', label: 'Code', width: 160, mono: true },
            { key: 'symbology', label: 'Type', width: 100, render: (c) => SYMBOLOGIES.find((s) => s.value === c.symbology)?.label || c.symbology },
            { key: 'source', label: 'Source', width: 110, render: (c) => sentence(c.source) },
            { key: 'pack', label: 'Pack', width: 110, render: (c) => (Number(c.packQuantity) > 1 ? `${fmt(c.packQuantity)}${c.packLabel ? ` · ${c.packLabel}` : ''}` : 'Single') },
            { key: 'status', label: 'Status', width: 140, render: (c) => <span style={{ display: 'inline-flex', gap: 4 }}><Badge tone={c.status === 'RETIRED' ? 'neutral' : 'success'}>{sentence(c.status)}</Badge>{(c.primary ?? c.isPrimary) && <Badge tone="brand">Primary</Badge>}</span> },
            {
              key: 'act', label: '', width: 90, render: (c) => c.status !== 'RETIRED' && (
                <Button size="sm" variant="ghost" onClick={() => { setRetiring(c); setReason(''); setMode('retire') }}>Retire</Button>
              ),
            },
          ]}
          rows={codes}
          rowKey={(c) => c.id}
          stickyHeader={false}
        />
      )}
    </Dialog>
  )
}

/* ── Labels tab ──────────────────────────────────────────────────────── */

function LabelsTab({ shell }) {
  const { showToast } = useStore()
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState('')
  const [hasCode, setHasCode] = useState('')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState({}) // stockItemId -> { item, copies }
  const [size, setSize] = useState('58x40')
  const [outputFormat, setOutputFormat] = useState('PDF')
  const [showPrice, setShowPrice] = useState(false)
  const [priceBasis, setPriceBasis] = useState('RETAIL')
  const [priceAt, setPriceAt] = useState(null)
  const [generateMissing, setGenerateMissing] = useState(true)
  const [busy, setBusy] = useState(false)
  const [codesFor, setCodesFor] = useState(null)
  const [missingCount, setMissingCount] = useState(null)
  const q = useDebounced(search.trim())

  const { data, items, loading, forbidden, reload } = usePagedList(
    fetchLabelItems,
    { q, kind, hasCode, page, size: PAGE_SIZE },
    'Could not load items',
  )

  useEffect(() => {
    let cancelled = false
    barcodeApi.listLabelItems({ hasCode: 'false', page: 0, size: 1 })
      .then((res) => { if (!cancelled) setMissingCount(res?.data?.totalItems ?? null) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  const picks = Object.values(selected)
  const totalLabels = picks.reduce((n, p) => n + (Number(p.copies) || 0), 0)
  const withoutCode = picks.filter((p) => !p.item.primaryCode).length

  const toggle = (item, on) => setSelected((s) => {
    const next = { ...s }
    if (on) next[item.stockItem.id] = { item, copies: next[item.stockItem.id]?.copies || 1 }
    else delete next[item.stockItem.id]
    return next
  })
  const setCopies = (id, copies) => setSelected((s) => ({ ...s, [id]: { ...s[id], copies } }))

  async function print() {
    if (!picks.length) return
    if (totalLabels > MAX_LABELS) return showToast('Too many labels', `A run can hold at most ${fmt(MAX_LABELS)} labels.`, true)
    if (withoutCode && !generateMissing) return showToast('Some items have no code', 'Tick “Generate missing codes” or remove them.', true)
    setBusy(true)
    try {
      const res = await barcodeApi.createLabelRun({
        size, outputFormat, showPrice, priceBasis: showPrice ? priceBasis : undefined,
        locationId: showPrice ? priceAt?.id : undefined, generateMissing,
        items: picks.map((p) => ({ stockItemId: p.item.stockItem.id, copies: Math.max(1, Number(p.copies) || 1) })),
      })
      const run = res?.data
      showToast('Labels ready', `${run?.ref}: ${fmt(run?.totalLabels)} labels${run?.codesGenerated ? `, ${fmt(run.codesGenerated)} new codes` : ''}.`)
      if (run?.downloadUrl) {
        const blob = await barcodeApi.downloadRun(run.downloadUrl, outputFormat)
        saveBlob(blob, `${run.ref || 'labels'}.${outputFormat === 'PDF' ? 'pdf' : 'zpl'}`)
      }
      setSelected({})
      if (run?.codesGenerated) reload()
    } catch (e) {
      showToast('Could not create labels', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  const pageIds = items.map((i) => i.stockItem.id)
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected[id])

  const columns = [
    {
      key: 'pick', label: '', width: 50,
      render: (r) => <span onClick={(e) => e.stopPropagation()}><Checkbox checked={!!selected[r.stockItem.id]} onChange={(on) => toggle(r, on)} /></span>,
    },
    { key: 'code', label: 'Item code', width: 120, mono: true },
    { key: 'name', label: 'Item', width: 240 },
    { key: 'kind', label: 'Kind', width: 150, render: (r) => <Badge tone={KIND_TONE[r.kind] || 'neutral'}>{sentence(r.kind)}</Badge> },
    { key: 'unit', label: 'Unit', width: 110, render: (r) => sentence(r.unit) },
    { key: 'primaryCode', label: 'Barcode', width: 170, mono: true, render: (r) => r.primaryCode || <span style={{ color: 'var(--text-muted)' }}>None yet</span> },
    { key: 'packCodes', label: 'Pack codes', width: 100, align: 'right', mono: true, render: (r) => fmt(r.packCodes) },
    {
      key: 'copies', label: 'Copies', width: 110, render: (r) => selected[r.stockItem.id] && (
        <span onClick={(e) => e.stopPropagation()}>
          <Input type="number" value={selected[r.stockItem.id].copies} onChange={(e) => setCopies(r.stockItem.id, e.target.value)} style={{ width: 80 }} />
        </span>
      ),
    },
  ]

  return (
    <ReportShell
      {...shell}
      stats={[
        { label: 'Items', value: fmt(data?.totalItems ?? 0) },
        { label: 'Selected', value: fmt(picks.length), hint: `${fmt(totalLabels)} labels` },
        { label: 'Without a code', value: missingCount == null ? '—' : fmt(missingCount), tone: missingCount ? 'warning' : undefined },
      ]}
      columns={columns}
      rows={items.map((r) => ({ ...r, id: r.stockItem.id }))}
      tableTitle="Items to label"
      onRowClick={setCodesFor}
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <Button variant="secondary" size="sm" onClick={() => items.forEach((i) => toggle(i, !allOnPage))} disabled={!items.length}>{allOnPage ? 'Untick this page' : 'Tick this page'}</Button>
          <Input label="Search" placeholder="Name or code" value={search} onChange={(e) => { setPage(0); setSearch(e.target.value) }} />
          <Select label="Kind" options={KINDS} value={kind} onChange={(e) => { setPage(0); setKind(val(e)) }} />
          <Segmented options={[{ value: '', label: 'All' }, { value: 'true', label: 'Has a code' }, { value: 'false', label: 'No code' }]} value={hasCode} onChange={(v) => { setPage(0); setHasCode(v) }} size="sm" />
        </div>
      }
      {...(forbidden ? FORBIDDEN_EMPTY : { emptyTitle: 'No items', emptyDescription: 'No registered item matches these filters.' })}
      footnote="Tick items and set the number of copies, then print. Click an item's row to see, generate, assign or retire its codes."
    >
      {missingCount > 0 && hasCode !== 'false' && (
        <Callout tone="warning" icon="triangle-alert" title={`${fmt(missingCount)} registered items have no code assigned`}>
          They cannot be scanned until they have one. Filter by “No code” to label them; a code is generated for each when the labels print.
        </Callout>
      )}
      <Panel
        title="Print settings"
        description={picks.length ? `${fmt(picks.length)} item${picks.length === 1 ? '' : 's'} · ${fmt(totalLabels)} label${totalLabels === 1 ? '' : 's'}${withoutCode ? ` · ${withoutCode} without a code` : ''}` : 'Tick the items to print below.'}
        actions={
          <div style={{ display: 'flex', gap: 8 }}>
            {picks.length > 0 && <Button variant="ghost" onClick={() => setSelected({})} disabled={busy}>Clear</Button>}
            <Button iconLeft="printer" onClick={print} disabled={busy || !picks.length}>{busy ? 'Preparing…' : `Print ${fmt(totalLabels)} labels`}</Button>
          </div>
        }
      >
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Select label="Label size" options={SIZES} value={size} onChange={(e) => setSize(val(e))} />
          <div>
            <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', marginBottom: 6 }}>Output</div>
            <Segmented options={[{ value: 'PDF', label: 'PDF' }, { value: 'ZPL', label: 'Zebra (ZPL)' }]} value={outputFormat} onChange={setOutputFormat} size="sm" />
          </div>
          <Checkbox label="Show price" checked={showPrice} onChange={setShowPrice} />
          {showPrice && (
            <>
              <Select label="Price" options={[{ value: 'RETAIL', label: 'Retail price' }, { value: 'DEALER', label: 'Dealer price' }]} value={priceBasis} onChange={(e) => setPriceBasis(val(e))} />
              <SearchableSelect label="Price at showroom" value={priceAt} onChange={setPriceAt} fetcher={searchShowrooms} getOptionLabel={(l) => l.name} getOptionValue={(l) => l.id} placeholder="Company price list" width={200} />
            </>
          )}
          <Checkbox label="Generate missing codes" checked={generateMissing} onChange={setGenerateMissing} />
        </div>
      </Panel>
      {loading && <Loader label="Loading items…" />}
      {codesFor && <CodesDialog key={codesFor.stockItem.id} item={codesFor} onClose={() => setCodesFor(null)} onChanged={reload} />}
    </ReportShell>
  )
}

/* ── Runs tab ────────────────────────────────────────────────────────── */

function RunsTab({ shell }) {
  const { showToast } = useStore()
  const [page, setPage] = useState(0)
  const [busyRef, setBusyRef] = useState(null)
  const { data, items, loading, forbidden } = usePagedList(fetchRuns, { page, size: PAGE_SIZE }, 'Could not load print runs')

  async function download(run) {
    setBusyRef(run.ref)
    try {
      const blob = await barcodeApi.downloadRun(run.downloadUrl, run.outputFormat)
      saveBlob(blob, `${run.ref}.${run.outputFormat === 'ZPL' ? 'zpl' : 'pdf'}`)
    } catch (e) {
      showToast('Could not download labels', e.message, true)
    } finally {
      setBusyRef(null)
    }
  }

  const columns = [
    { key: 'ref', label: 'Run', width: 110, mono: true },
    { key: 'createdAt', label: 'Created', width: 170, render: (r) => fmtDateTime(r.createdAt) },
    { key: 'createdBy', label: 'By', width: 160, render: (r) => r.createdBy?.name || '—' },
    { key: 'outputFormat', label: 'Format', width: 100 },
    { key: 'items', label: 'Items', width: 90, align: 'right', mono: true, render: (r) => fmt(r.items) },
    { key: 'totalLabels', label: 'Labels', width: 100, align: 'right', mono: true, render: (r) => fmt(r.totalLabels) },
    { key: 'codesGenerated', label: 'New codes', width: 110, align: 'right', mono: true, render: (r) => fmt(r.codesGenerated) },
    { key: 'dl', label: '', width: 120, render: (r) => <Button size="sm" variant="ghost" iconLeft="download" disabled={busyRef === r.ref} onClick={() => download(r)}>Download</Button> },
  ]

  return (
    <ReportShell
      {...shell}
      stats={[{ label: 'Print runs', value: fmt(data?.totalItems ?? 0) }]}
      columns={columns}
      rows={items.map((r) => ({ ...r, id: r.ref }))}
      tableTitle="Print runs"
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      {...(forbidden ? FORBIDDEN_EMPTY : { emptyTitle: 'No print runs yet', emptyDescription: 'Runs created from the Generate labels tab appear here.' })}
    >
      {loading && <Loader label="Loading print runs…" />}
    </ReportShell>
  )
}

export default function ScanAndLabel({ leaf, moduleLabel, parentLabel }) {
  const [tab, setTab] = useState('scan')
  const shell = {
    wide: true,
    crumbs: [moduleLabel, parentLabel].filter(Boolean),
    title: leaf?.label || 'Scan & Label',
    icon: leaf?.icon || 'qr-code',
    description: 'Look up any scanned code, review the scan log, and print barcode or QR labels for registered items.',
    tabs: TABS,
    tab,
    onTabChange: setTab,
  }
  if (tab === 'labels') return <LabelsTab shell={shell} />
  if (tab === 'runs') return <RunsTab shell={shell} />
  return <ScanTab shell={shell} />
}
