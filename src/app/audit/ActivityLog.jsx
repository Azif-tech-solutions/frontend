// ActivityLog.jsx — Audit › Activity Log
// Every recorded action across the company (sales, payments, stock moves,
// setting changes…), newest first, from GET /audit/activity. Click an entry to
// see its details and the full history of the record it belongs to.
// Also used by Cashier Operations with `fixedModule="cashier"`.
import { useCallback, useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import { ReportTable } from '../../ds/components/data/ReportTable.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { MetaRow, Panel } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDateTime } from '../utils.js'
import { PERIOD_OPTIONS, periodRange, matchPeriod } from '../periods.js'
import AuditApi from '../../api/AuditApi.ts'
import { MODULES, describeEvent, recordTypeLabel, searchLocations, searchMembers } from './auditShared.js'

const auditApi = new AuditApi()
const PAGE_SIZE = 50

const actorName = (r) => r.actor?.name || r.actor?.email || r.actorLabel || 'System'

/** One entry's details plus every other entry recorded against the same record. */
function EntryDetail({ entry, onClose }) {
  const { showToast } = useStore()
  const [history, setHistory] = useState(null)

  useEffect(() => {
    if (!entry?.ref) return
    let cancelled = false
    // The log rows carry the record's reference, not its id, so the record's
    // history is the log filtered to that reference and record type.
    auditApi
      .listActivity({ ref: entry.ref, aggregateType: entry.aggregateType || undefined, size: 100 })
      .then((res) => { if (!cancelled) setHistory([...(res?.data?.items || [])].reverse()) })
      .catch((e) => !cancelled && showToast('Could not load record history', e.message, true))
    return () => { cancelled = true }
  }, [entry, showToast])

  if (!entry) return null
  const ev = describeEvent(entry.eventType)
  const payload = entry.payload && Object.keys(entry.payload).length ? entry.payload : null

  return (
    <Dialog open width={760} title={`${ev.module} · ${ev.action}`} description={entry.summary} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <MetaRow label="When" value={fmtDateTime(entry.occurredAt)} />
          <MetaRow label="Done by" value={`${actorName(entry)}${entry.actor?.email && entry.actor?.name ? ` · ${entry.actor.email}` : ''}`} />
          <MetaRow label="Location" value={entry.location ? `${entry.location.name} · ${entry.location.code}` : '—'} />
          <MetaRow label="Record" value={`${recordTypeLabel(entry.aggregateType)} ${entry.ref || ''}`} mono />
          <MetaRow label="Event code" value={entry.eventType} mono />
        </div>
        {payload && (
          <Panel title="Details recorded">
            <pre style={{ margin: 0, maxHeight: 220, overflow: 'auto', font: 'var(--fw-regular) var(--text-xs)/1.5 var(--font-mono)', color: 'var(--text-strong)', whiteSpace: 'pre-wrap' }}>
              {JSON.stringify(payload, null, 2)}
            </pre>
          </Panel>
        )}
        {entry.ref && (
          <Panel title={`History of ${entry.ref}`} padding={0}>
            {!history ? (
              <div style={{ padding: 16 }}><Loader label="Loading history…" /></div>
            ) : (
              <ReportTable
                columns={[
                  { key: 'occurredAt', label: 'When', width: 170, render: (h) => fmtDateTime(h.occurredAt) },
                  { key: 'event', label: 'What happened', width: 200, render: (h) => describeEvent(h.eventType).action },
                  { key: 'summary', label: 'Summary', width: 280 },
                  { key: 'by', label: 'By', width: 140, render: actorName },
                ]}
                rows={history}
                rowKey={(h, i) => `${h.occurredAt}-${i}`}
                stickyHeader={false}
                style={{ border: 'none', borderRadius: 0 }}
              />
            )}
          </Panel>
        )}
      </div>
    </Dialog>
  )
}

export default function ActivityLog({ leaf, moduleLabel, parentLabel, fixedModule, title, description, tabs, tab, onTabChange }) {
  const { showToast } = useStore()

  const [module, setModule] = useState(fixedModule || '')
  const [eventInput, setEventInput] = useState('')
  const [eventType, setEventType] = useState('')
  const [refInput, setRefInput] = useState('')
  const [ref, setRef] = useState('')
  const [location, setLocation] = useState(null)
  const [actor, setActor] = useState(null)
  const init = periodRange('month')
  const [from, setFrom] = useState(init.from)
  const [to, setTo] = useState(init.to)
  const [page, setPage] = useState(0)

  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(null)
  const close = useCallback(() => setOpen(null), [])

  // Debounce the free-text filters.
  useEffect(() => {
    const t = setTimeout(() => { setEventType(eventInput.trim()); setRef(refInput.trim()) }, 350)
    return () => clearTimeout(t)
  }, [eventInput, refInput])

  const dateError = from && to && to < from ? 'Must be on or after From' : undefined

  useEffect(() => {
    if (dateError) return
    let cancelled = false
    auditApi
      .listActivity({
        module: module || undefined,
        eventType: eventType || undefined,
        ref: ref || undefined,
        locationId: location?.id || undefined,
        actorUserId: actor?.id || undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        size: PAGE_SIZE,
      })
      .then((res) => { if (!cancelled) setResult(res?.data || null) })
      .catch((e) => !cancelled && showToast('Could not load the activity log', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [module, eventType, ref, location?.id, actor?.id, from, to, page, dateError, showToast])

  const first = (fn) => (v) => { setPage(0); fn(v) }
  const items = result?.items || []
  const people = new Set(items.map(actorName)).size

  const columns = [
    { key: 'occurredAt', label: 'When', width: 170, render: (r) => fmtDateTime(r.occurredAt) },
    ...(fixedModule ? [] : [{ key: 'module', label: 'Module', width: 130, render: (r) => <Badge tone="neutral">{describeEvent(r.eventType).module}</Badge> }]),
    { key: 'event', label: 'What happened', width: 200, render: (r) => describeEvent(r.eventType).action },
    { key: 'summary', label: 'Summary', width: 340 },
    { key: 'ref', label: 'Reference', width: 120, mono: true, render: (r) => r.ref || '—' },
    { key: 'aggregateType', label: 'Record type', width: 150, render: (r) => recordTypeLabel(r.aggregateType) },
    { key: 'location', label: 'Location', width: 170, render: (r) => r.location?.name || '—' },
    { key: 'actor', label: 'Done by', width: 160, render: actorName },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel]}
      title={title || leaf?.label || 'Activity Log'}
      icon={leaf?.icon}
      tabs={tabs}
      tab={tab}
      onTabChange={onTabChange}
      description={description || 'Every action recorded across the company — sales, payments, stock movements, transfers, commission runs and setting changes — with who did it, where and when. Click an entry to see its details and the full history of that record.'}
      stats={[
        { label: 'Entries', value: fmt(result?.totalItems || 0), hint: result?.totalPages > 1 ? `page ${page + 1} of ${result.totalPages}` : undefined },
        { label: 'People on this page', value: String(people) },
        { label: 'Period', value: from && to ? `${from} → ${to}` : 'All time' },
      ]}
      columns={columns}
      rows={items.map((r, i) => ({ ...r, id: `${r.occurredAt}-${r.ref}-${i}` }))}
      onRowClick={(r) => setOpen(r)}
      tableTitle="Activity, newest first"
      pagination={{ page, pageCount: result?.totalPages || 0, pageSize: PAGE_SIZE, total: result?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
          {!fixedModule && <Select label="Module" options={MODULES} value={module} onChange={(e) => first(setModule)(e?.target ? e.target.value : e)} style={{ width: 170 }} />}
          <Input label="Reference" placeholder="TXN-28, INV-7…" value={refInput} onChange={(e) => { setPage(0); setRefInput(e.target.value) }} />
          <Input label="Event code" placeholder="e.g. cashier.sale.completed" value={eventInput} onChange={(e) => { setPage(0); setEventInput(e.target.value) }} />
          <SearchableSelect label="Location" value={location} onChange={first(setLocation)} fetcher={searchLocations} getOptionLabel={(l) => l.label} getOptionValue={(l) => l.id} placeholder="All locations" width={210} />
          <SearchableSelect label="Done by" value={actor} onChange={first(setActor)} fetcher={searchMembers} getOptionLabel={(m) => m.label} getOptionValue={(m) => m.id} placeholder="Anyone" width={200} />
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
      emptyTitle="No activity found"
      emptyDescription="Widen the dates or clear some filters."
      footnote="Entries cannot be edited or deleted. Clear From and To to search all time."
    >
      {loading && <Loader label="Loading activity…" />}
      <EntryDetail entry={open} onClose={close} />
    </ReportShell>
  )
}
