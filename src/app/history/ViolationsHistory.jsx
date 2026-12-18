// ViolationsHistory.jsx — History › Violations/Fraud History (PRD 5.6.4)
// Internal audit records of suspected or confirmed staff violations
// (GET /history/violations). Click a record to see its investigation trail and
// add a note, change severity/amount, conclude or reopen it. Records can also be
// raised by hand, or opened from an audit alert (Audit › Alerts).
import { useCallback, useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { Panel, MetaRow } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDate, fmtDateTime, money, moneyShort } from '../utils.js'
import HistoryApi from '../../api/HistoryApi.ts'
import {
  PAGE_SIZE, usePagedList, useDebounced, searchLocations, searchMembers, sentence, FORBIDDEN_EMPTY,
} from '../listing.js'

const historyApi = new HistoryApi()
const fetchViolations = (q) => historyApi.listViolations(q)

// Values from GET /history/violations/filters.
const CATEGORIES = [
  'DEALER_FUNDS_TAMPERING', 'UNAUTHORISED_WITHDRAWAL', 'CASH_SHORTAGE', 'STOCK_DISCREPANCY',
  'UNAUTHORISED_DISCOUNT', 'RECEIPT_MANIPULATION', 'DATA_MANIPULATION', 'POLICY_BREACH', 'OTHER',
].map((v) => ({ value: v, label: sentence(v) }))
const SEVERITIES = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
]
const STATUSES = [
  { value: '', label: 'All' },
  { value: 'UNDER_INVESTIGATION', label: 'Under investigation' },
  { value: 'SUBSTANTIATED', label: 'Substantiated' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'DISMISSED', label: 'Dismissed' },
]
const OUTCOMES = STATUSES.filter((s) => s.value && s.value !== 'UNDER_INVESTIGATION')
const STATUS_TONE = { UNDER_INVESTIGATION: 'warning', SUBSTANTIATED: 'danger', RESOLVED: 'success', DISMISSED: 'neutral' }
const SEVERITY_TONE = { LOW: 'neutral', MEDIUM: 'warning', HIGH: 'danger' }
const MIN_DESCRIPTION = 20
const val = (e) => (e?.target ? e.target.value : e)

/** The open-record status ("UNDER_INVESTIGATION") or the concluded outcome. */
const stateOf = (r) => r.status || r.outcome
const isOpen = (r) => String(stateOf(r) || '').toUpperCase() === 'UNDER_INVESTIGATION'

function RaiseDialog({ open, onClose, onDone }) {
  const { showToast } = useStore()
  const [subject, setSubject] = useState(null)
  const [location, setLocation] = useState(null)
  const [category, setCategory] = useState('')
  const [severity, setSeverity] = useState('MEDIUM')
  const [amount, setAmount] = useState('')
  const [occurredOn, setOccurredOn] = useState('')
  const [description, setDescription] = useState('')
  const [linkedRef, setLinkedRef] = useState('')
  const [busy, setBusy] = useState(false)

  const descError = description.trim() && description.trim().length < MIN_DESCRIPTION ? `At least ${MIN_DESCRIPTION} characters` : undefined
  const canSave = subject && category && severity && description.trim().length >= MIN_DESCRIPTION && !busy

  async function save() {
    if (!canSave) return
    setBusy(true)
    try {
      const res = await historyApi.raiseViolation({
        subjectUserId: subject.id,
        locationId: location?.id,
        category,
        severity,
        description: description.trim(),
        amountInvolved: amount ? Number(amount) : undefined,
        occurredOn: occurredOn || undefined,
        linkedRefs: linkedRef.trim() ? [{ type: 'OTHER', ref: linkedRef.trim() }] : undefined,
      })
      showToast('Violation recorded', `${res?.data?.ref || 'The record'} is now under investigation.`)
      onDone(res?.data)
    } catch (e) {
      showToast('Could not record violation', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      width={620}
      title="Raise a violation record"
      description="Record a suspected policy violation against a member of staff. It stays under investigation until concluded."
      onClose={() => !busy && onClose()}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={save} disabled={!canSave}>{busy ? 'Saving…' : 'Raise record'}</Button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <SearchableSelect label="Staff member *" value={subject} onChange={setSubject} fetcher={searchMembers} getOptionLabel={(m) => m.label} getOptionValue={(m) => m.id} placeholder="Who is it about?" />
          <SearchableSelect label="Location" value={location} onChange={setLocation} fetcher={searchLocations} getOptionLabel={(l) => l.label || l.name} getOptionValue={(l) => l.id} placeholder="Where it happened" />
          <Select label="Category *" options={CATEGORIES} value={category} onChange={(e) => setCategory(val(e))} placeholder="Choose a category" />
          <Select label="Severity *" options={SEVERITIES} value={severity} onChange={(e) => setSeverity(val(e))} />
          <Input label="Amount involved (₦)" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
          <Input label="Occurred on" type="date" value={occurredOn} onChange={(e) => setOccurredOn(e.target.value)} />
        </div>
        <Input label="What happened *" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the suspected violation" error={descError} />
        <Input label="Linked reference" value={linkedRef} onChange={(e) => setLinkedRef(e.target.value)} placeholder="e.g. TXN-30, WW-7 or RC-12 (optional)" />
      </div>
    </Dialog>
  )
}

/** One record with its investigation trail, and the actions on it. */
function ViolationDetail({ id, onClose, onChanged }) {
  const { showToast } = useStore()
  const [rec, setRec] = useState(null)
  const [action, setAction] = useState(null) // note | edit | conclude | reopen
  const [text, setText] = useState('')
  const [outcome, setOutcome] = useState('SUBSTANTIATED')
  const [severity, setSeverity] = useState('')
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    historyApi.getViolationDetailed(id)
      .then((res) => { if (!cancelled) setRec(res?.data || null) })
      .catch((e) => {
        if (cancelled) return
        showToast('Could not load violation', e.message, true)
        onClose()
      })
    return () => { cancelled = true }
  }, [id, showToast, onClose])

  function start(a) {
    setAction(a)
    setText('')
    setSeverity(rec?.severity || 'MEDIUM')
    setAmount(rec?.amountInvolved != null ? String(rec.amountInvolved) : '')
  }

  async function submit() {
    setBusy(true)
    try {
      let res
      if (action === 'note') res = await historyApi.addNoteViolation(id, { note: text.trim() })
      if (action === 'edit') res = await historyApi.editViolation(id, { severity, amountInvolved: amount === '' ? undefined : Number(amount), note: text.trim() })
      if (action === 'conclude') res = await historyApi.concludeViolation(id, { outcome, conclusion: text.trim() })
      if (action === 'reopen') res = await historyApi.reopenViolation(id, { reason: text.trim() })
      setRec(res?.data || rec)
      setAction(null)
      showToast('Saved', `${rec?.ref || 'The record'} was updated.`)
      onChanged()
    } catch (e) {
      showToast('Could not update the record', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  const open = rec && isOpen(rec)
  // The backend wants a conclusion of at least 20 characters.
  const tooShort = action === 'conclude' && text.trim().length < MIN_DESCRIPTION
  const textLabel = { note: 'Note *', edit: 'Why the change *', conclude: 'Conclusion *', reopen: 'New evidence / reason *' }[action]

  return (
    <Dialog
      open
      width={820}
      title={rec ? `${rec.ref} — ${sentence(rec.category)}` : 'Violation record'}
      description={rec ? `${rec.subject?.name || '—'}${rec.location?.name ? ` · ${rec.location.name}` : ''}` : ''}
      onClose={() => !busy && onClose()}
      footer={
        action ? (
          <>
            <Button variant="secondary" onClick={() => setAction(null)} disabled={busy}>Back</Button>
            <Button onClick={submit} disabled={busy || !text.trim() || tooShort}>{busy ? 'Saving…' : 'Save'}</Button>
          </>
        ) : rec ? (
          <>
            <Button variant="secondary" iconLeft="message-square" onClick={() => start('note')}>Add note</Button>
            {open && <Button variant="secondary" iconLeft="pencil" onClick={() => start('edit')}>Change severity / amount</Button>}
            {open && <Button iconLeft="gavel" onClick={() => start('conclude')}>Conclude</Button>}
            {!open && <Button variant="secondary" iconLeft="rotate-ccw" onClick={() => start('reopen')}>Reopen</Button>}
          </>
        ) : null
      }
    >
      {!rec ? (
        <Loader label="Loading…" />
      ) : action ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {action === 'conclude' && (
            <>
              <Segmented options={OUTCOMES} value={outcome} onChange={setOutcome} size="sm" />
              <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>A record is concluded by a second person, unless you are an Administrator.</div>
            </>
          )}
          {action === 'edit' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Select label="Severity" options={SEVERITIES} value={severity} onChange={(e) => setSeverity(val(e))} />
              <Input label="Amount involved (₦)" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
          )}
          <Input label={textLabel} value={text} onChange={(e) => setText(e.target.value)} error={text.trim() && tooShort ? `At least ${MIN_DESCRIPTION} characters` : undefined} />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 24px' }}>
            <MetaRow label="Status" value={<Badge tone={STATUS_TONE[rec.status] || 'neutral'}>{sentence(rec.status)}</Badge>} />
            <MetaRow label="Severity" value={<Badge tone={SEVERITY_TONE[rec.severity] || 'neutral'}>{sentence(rec.severity)}</Badge>} />
            <MetaRow label="Amount involved" value={rec.amountInvolved != null ? money(rec.amountInvolved) : '—'} mono />
            <MetaRow label="Occurred on" value={rec.occurredOn ? fmtDate(rec.occurredOn) : '—'} />
            <MetaRow label="Raised by" value={`${rec.raisedBy?.name || '—'} · ${rec.raisedAt ? fmtDateTime(rec.raisedAt) : ''}`} />
            <MetaRow label="Source" value={rec.source === 'ALERT' ? 'Audit alert' : 'Raised by hand'} />
            {rec.linkedRefs?.length > 0 && <MetaRow label="Linked" value={rec.linkedRefs.map((l) => l.ref).join(', ')} mono />}
            {rec.concludedAt && <MetaRow label="Concluded by" value={`${rec.concludedBy?.name || '—'} · ${fmtDateTime(rec.concludedAt)}`} />}
          </div>
          <Panel title="What happened">
            <div style={{ whiteSpace: 'pre-wrap' }}>{rec.description}</div>
            {rec.conclusion && (
              <div style={{ marginTop: 12 }}>
                <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>Conclusion</div>
                <div style={{ whiteSpace: 'pre-wrap' }}>{rec.conclusion}</div>
              </div>
            )}
          </Panel>
          <Panel title="Investigation trail">
            {(rec.events || []).length === 0 ? (
              <div style={{ color: 'var(--text-muted)' }}>No activity yet.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {rec.events.map((ev, i) => (
                  <div key={i} style={{ borderLeft: '2px solid var(--border-default)', paddingLeft: 10 }}>
                    <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>
                      {fmtDateTime(ev.at)} · {ev.by?.name || 'System'}
                    </div>
                    <div>
                      <strong>{sentence(ev.kind)}</strong>
                      {(ev.fromValue || ev.toValue) && ` — ${sentence(ev.fromValue) || '—'} → ${sentence(ev.toValue) || '—'}`}
                    </div>
                    {ev.note && <div style={{ whiteSpace: 'pre-wrap' }}>{ev.note}</div>}
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      )}
    </Dialog>
  )
}

/** Totals for one staff member, shown when the staff filter is set. */
function StaffPanel({ userId }) {
  const [panel, setPanel] = useState(null)
  useEffect(() => {
    let cancelled = false
    historyApi.getStaffViolationsRecords(userId)
      .then((res) => { if (!cancelled) setPanel(res?.data || null) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [userId])
  const st = panel?.stats
  if (!st) return null
  return (
    <Panel title={`Record for ${panel.staff?.user?.name || 'this staff member'}`} description={panel.staff?.location?.name || 'All locations'}>
      <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>
        <MetaRow label="Records on file" value={fmt(st.recordsOnFile)} />
        <MetaRow label="Under investigation" value={fmt(st.underInvestigation)} />
        <MetaRow label="Substantiated" value={fmt(st.substantiated)} />
        <MetaRow label="Amount involved" value={money(st.amountInvolved)} mono />
        <MetaRow label="Alerts cleared without a case" value={fmt(st.clearedWithoutCase)} />
      </div>
    </Panel>
  )
}

export default function ViolationsHistory({ leaf, moduleLabel, parentLabel }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [category, setCategory] = useState('')
  const [severity, setSeverity] = useState('')
  const [staff, setStaff] = useState(null)
  const [location, setLocation] = useState(null)
  const [page, setPage] = useState(0)
  const [openId, setOpenId] = useState(null)
  const [raising, setRaising] = useState(false)
  const q = useDebounced(search.trim())
  const closeDetail = useCallback(() => setOpenId(null), [])

  const { data, items, loading, forbidden, reload } = usePagedList(
    fetchViolations,
    { q, status, category, severity, subjectUserId: staff?.id, locationId: location?.id, page, size: PAGE_SIZE },
    'Could not load violations',
  )
  const reset = (fn) => (v) => { setPage(0); fn(v) }
  const amountOnPage = items.reduce((t, r) => t + (Number(r.amountInvolved) || 0), 0)

  const columns = [
    { key: 'ref', label: 'Reference', width: 110, mono: true },
    { key: 'dateRaised', label: 'Date raised', width: 120, render: (r) => (r.dateRaised ? fmtDate(r.dateRaised) : '—') },
    { key: 'subject', label: 'Staff member', width: 170, render: (r) => r.subject?.name || '—' },
    { key: 'location', label: 'Location', width: 160, render: (r) => r.location?.name || '—' },
    { key: 'category', label: 'Category', width: 200, render: (r) => sentence(r.category) },
    { key: 'description', label: 'Record', width: 340 },
    { key: 'amountInvolved', label: 'Amount involved', width: 150, align: 'right', mono: true, render: (r) => (r.amountInvolved != null ? money(r.amountInvolved) : '—') },
    { key: 'severity', label: 'Severity', width: 110, render: (r) => <Badge tone={SEVERITY_TONE[r.severity] || 'neutral'}>{sentence(r.severity)}</Badge> },
    { key: 'raisedBy', label: 'Raised by', width: 150, render: (r) => r.raisedBy?.name || '—' },
    { key: 'outcome', label: 'Outcome', width: 170, render: (r) => <Badge tone={STATUS_TONE[stateOf(r)] || 'neutral'}>{sentence(stateOf(r))}</Badge> },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel].filter(Boolean)}
      title={leaf?.label || 'Violations/Fraud History'}
      icon={leaf?.icon || 'shield-alert'}
      description="Internal audit record of suspected or confirmed staff violations, with particular attention to dealer funds and unauthorised financial actions. Click a record to see and continue its investigation."
      headerActions={<Button iconLeft="plus" onClick={() => setRaising(true)}>Raise violation</Button>}
      stats={[
        { label: 'Records', value: fmt(data?.totalItems ?? 0) },
        { label: 'Amount involved', value: moneyShort(amountOnPage), hint: 'this page' },
      ]}
      columns={columns}
      rows={items}
      tableTitle="Violation records"
      onRowClick={(r) => setOpenId(r.id)}
      pagination={{ page, pageCount: data?.totalPages || 0, pageSize: PAGE_SIZE, total: data?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Input label="Search" placeholder="Reference or description" value={search} onChange={(e) => { setPage(0); setSearch(e.target.value) }} />
            <SearchableSelect label="Staff member" value={staff} onChange={reset(setStaff)} fetcher={searchMembers} getOptionLabel={(m) => m.label} getOptionValue={(m) => m.id} placeholder="All staff" width={190} />
            <SearchableSelect label="Location" value={location} onChange={reset(setLocation)} fetcher={searchLocations} getOptionLabel={(l) => l.label || l.name} getOptionValue={(l) => l.id} placeholder="All locations" width={190} />
            <Select label="Category" options={[{ value: '', label: 'Any category' }, ...CATEGORIES]} value={category} onChange={(e) => { setPage(0); setCategory(val(e)) }} />
            <Select label="Severity" options={[{ value: '', label: 'Any severity' }, ...SEVERITIES]} value={severity} onChange={(e) => { setPage(0); setSeverity(val(e)) }} />
          </div>
          <Segmented options={STATUSES} value={status} onChange={reset(setStatus)} size="sm" />
        </div>
      }
      {...(forbidden ? FORBIDDEN_EMPTY : { emptyTitle: 'No violation records', emptyDescription: 'Nothing has been recorded for these filters.' })}
      footnote="You never see records where you are the staff member concerned. Records opened from an audit alert show “Audit alert” as their source."
    >
      {staff?.id && <StaffPanel key={staff.id} userId={staff.id} />}
      {loading && <Loader label="Loading violations…" />}
      {openId && <ViolationDetail key={openId} id={openId} onClose={closeDetail} onChanged={reload} />}
      <RaiseDialog key={raising ? 'open' : 'closed'} open={raising} onClose={() => setRaising(false)} onDone={() => { setRaising(false); reload() }} />
    </ReportShell>
  )
}
