// AuditAlerts.jsx — Audit › Audit Alerts
// Suspicious events the backend flags on its own (wallet reversals, large
// discounts, cash shortages…), from GET /history/audit-alerts. An alert can be
// dismissed with a reason or opened as a violation record for investigation.
import { useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { MetaRow } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDateTime, money, moneyShort } from '../utils.js'
import HistoryApi from '../../api/HistoryApi.ts'

const historyApi = new HistoryApi()
const PAGE_SIZE = 50

const STATUSES = [
  { value: 'OPEN', label: 'Open' },
  { value: 'OPENED_AS_RECORD', label: 'Opened as record' },
  { value: 'DISMISSED', label: 'Dismissed' },
]
const STATUS_TONE = { OPEN: 'danger', OPENED_AS_RECORD: 'warning', DISMISSED: 'neutral' }
const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.value, s.label]))

// Values from GET /history/violations/filters.
const CATEGORIES = [
  'DEALER_FUNDS_TAMPERING', 'UNAUTHORISED_WITHDRAWAL', 'CASH_SHORTAGE', 'STOCK_DISCREPANCY',
  'UNAUTHORISED_DISCOUNT', 'RECEIPT_MANIPULATION', 'DATA_MANIPULATION', 'POLICY_BREACH', 'OTHER',
].map((v) => ({ value: v, label: v.toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) }))
const SEVERITIES = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
]

const rule = (code) => String(code || '—').toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
const val = (e) => (e?.target ? e.target.value : e)

export default function AuditAlerts({ leaf, moduleLabel, parentLabel }) {
  const { showToast } = useStore()
  const [status, setStatus] = useState('OPEN')
  const [page, setPage] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)

  const [selected, setSelected] = useState(null)
  const [mode, setMode] = useState(null) // 'dismiss' | 'record'
  const [reason, setReason] = useState('')
  const [category, setCategory] = useState('OTHER')
  const [severity, setSeverity] = useState('MEDIUM')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    historyApi
      .getAuditAlerts({ status, page, size: PAGE_SIZE })
      .then((res) => { if (!cancelled) setResult(res?.data || null) })
      .catch((e) => !cancelled && showToast('Could not load audit alerts', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [status, page, refreshKey, showToast])

  function openAction(alert, next) {
    setSelected(alert)
    setMode(next)
    setReason(next === 'record' ? alert.summary || '' : '')
    setCategory('OTHER')
    setSeverity('MEDIUM')
  }
  const closeAction = () => !busy && (setSelected(null), setMode(null))

  // Dismissing needs a reason; a violation record needs at least 20 characters of description.
  const actionError =
    mode === 'dismiss' ? (!reason.trim() ? 'Give a reason' : '') :
    mode === 'record' ? (reason.trim().length < 20 ? 'Describe what happened (at least 20 characters)' : '') : ''

  async function submit() {
    if (actionError || !selected) return
    setBusy(true)
    try {
      if (mode === 'dismiss') {
        await historyApi.dismissAlert(selected.id, { reason: reason.trim() })
        showToast('Alert dismissed', rule(selected.ruleCode))
      } else {
        await historyApi.openViolationRecordFromAlert(selected.id, {
          subjectUserId: selected.subject?.id,
          locationId: selected.location?.id,
          category,
          severity,
          description: reason.trim(),
          amountInvolved: selected.amount ?? undefined,
          linkedRefs: (selected.evidence?.refs || []).map((r) => ({ type: r.type, ref: r.ref })),
        })
        showToast('Violation record opened', 'Follow it up under History › Violations/Fraud History.')
      }
      setSelected(null)
      setMode(null)
      setRefreshKey((k) => k + 1)
    } catch (e) {
      showToast(mode === 'dismiss' ? 'Could not dismiss alert' : 'Could not open violation record', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  const items = result?.items || []
  const amount = items.reduce((n, a) => n + (Number(a.amount) || 0), 0)

  const columns = [
    { key: 'createdAt', label: 'Raised', width: 170, render: (a) => fmtDateTime(a.createdAt) },
    { key: 'ruleCode', label: 'Rule', width: 170, render: (a) => rule(a.ruleCode) },
    { key: 'summary', label: 'What happened', width: 300 },
    { key: 'subject', label: 'Staff member', width: 170, render: (a) => a.subject?.name || a.subject?.email || '—' },
    { key: 'location', label: 'Location', width: 170, render: (a) => a.location?.name || '—' },
    { key: 'amount', label: 'Amount', width: 130, align: 'right', mono: true, render: (a) => (a.amount == null ? '—' : money(a.amount)) },
    { key: 'refs', label: 'Records', width: 150, mono: true, render: (a) => (a.evidence?.refs || []).map((r) => r.ref).join(', ') || '—' },
    { key: 'status', label: 'Status', width: 140, render: (a) => <Badge tone={STATUS_TONE[a.status] || 'neutral'}>{STATUS_LABEL[a.status] || a.status}</Badge> },
    {
      key: 'actions', label: '', width: 230,
      render: (a) =>
        a.status === 'OPEN' ? (
          <div style={{ display: 'flex', gap: 6 }}>
            <Button size="sm" variant="secondary" onClick={(e) => { e.stopPropagation(); openAction(a, 'record') }}>Investigate</Button>
            <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); openAction(a, 'dismiss') }}>Dismiss</Button>
          </div>
        ) : null,
    },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel]}
      title={leaf?.label || 'Audit Alerts'}
      icon={leaf?.icon}
      description="Events the system flags automatically for review — wallet reversals, unusual discounts, cash shortages and similar. Investigate an alert to open a violation record, or dismiss it with a reason. Nothing is deleted."
      stats={[
        { label: `${STATUS_LABEL[status]} alerts`, value: fmt(result?.totalItems || 0), tone: status === 'OPEN' && result?.totalItems ? 'negative' : undefined },
        { label: 'Amount involved (this page)', value: moneyShort(amount) },
      ]}
      columns={columns}
      rows={items.map((a) => ({ ...a, id: a.id }))}
      tableTitle="Alerts, newest first"
      pagination={{ page, pageCount: result?.totalPages || 0, pageSize: PAGE_SIZE, total: result?.totalItems || 0, onPage: setPage }}
      tableActions={<Segmented options={STATUSES} value={status} onChange={(v) => { setPage(0); setStatus(v) }} size="sm" />}
      emptyTitle={status === 'OPEN' ? 'No open alerts' : 'No alerts'}
      emptyDescription="Nothing needs reviewing here right now."
    >
      {loading && <Loader label="Loading alerts…" />}

      <Dialog
        open={!!selected}
        width={560}
        title={mode === 'dismiss' ? 'Dismiss this alert?' : 'Open a violation record'}
        description={selected ? `${rule(selected.ruleCode)} · ${selected.summary}` : ''}
        onClose={closeAction}
        footer={
          <>
            <Button variant="secondary" onClick={closeAction} disabled={busy}>Cancel</Button>
            <Button onClick={submit} disabled={busy || !!actionError}>{busy ? 'Saving…' : mode === 'dismiss' ? 'Dismiss alert' : 'Open record'}</Button>
          </>
        }
      >
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <MetaRow label="Staff member" value={selected.subject?.name || '—'} />
              <MetaRow label="Location" value={selected.location?.name || '—'} />
              <MetaRow label="Amount" value={selected.amount == null ? '—' : money(selected.amount)} mono />
            </div>
            {mode === 'record' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Select label="Category *" options={CATEGORIES} value={category} onChange={(e) => setCategory(val(e))} />
                <Select label="Severity *" options={SEVERITIES} value={severity} onChange={(e) => setSeverity(val(e))} />
              </div>
            )}
            <Input
              label={mode === 'dismiss' ? 'Reason *' : 'What happened *'}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={mode === 'dismiss' ? 'Why is this alert not a concern?' : 'Describe the suspected violation'}
              error={reason && actionError ? actionError : undefined}
            />
          </div>
        )}
      </Dialog>
    </ReportShell>
  )
}
