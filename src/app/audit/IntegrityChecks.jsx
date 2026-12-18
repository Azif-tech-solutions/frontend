// IntegrityChecks.jsx — Audit › Integrity Checks
// The backend checks its own books every night (stock vs reservations, ledger
// balances…). This lists the runs from GET /audit/integrity/runs, shows each
// run's findings, and lets an administrator run the checks now.
import { useCallback, useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import { ReportTable } from '../../ds/components/data/ReportTable.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDateTime } from '../utils.js'
import AuditApi from '../../api/AuditApi.ts'

const auditApi = new AuditApi()
const PAGE_SIZE = 30

const STATUS_TONE = { CLEAN: 'success', PASSED: 'success', FINDINGS: 'warning', FAILED: 'danger', RUNNING: 'info' }
const SEVERITY_TONE = { INFO: 'neutral', WARNING: 'warning', ERROR: 'danger', CRITICAL: 'danger' }
const sentence = (s) => String(s || '—').toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())

function RunFindings({ runId, onClose }) {
  const { showToast } = useStore()
  const [detail, setDetail] = useState(null)

  useEffect(() => {
    if (!runId) return
    let cancelled = false
    auditApi
      .getIntegrityRun(runId)
      .then((res) => { if (!cancelled) setDetail(res?.data || null) })
      .catch((e) => {
        if (cancelled) return
        showToast('Could not load run', e.message, true)
        onClose()
      })
    return () => { cancelled = true }
  }, [runId, showToast, onClose])

  const findings = detail?.findings || []
  return (
    <Dialog open={!!runId} width={820} title="Integrity run findings" description={detail ? `${fmtDateTime(detail.run?.startedAt)} · ${detail.run?.checksRun} checks` : ''} onClose={onClose}>
      {!detail ? (
        <Loader label="Loading…" />
      ) : findings.length === 0 ? (
        <div style={{ color: 'var(--success)' }}>Every check passed. Nothing to fix.</div>
      ) : (
        <ReportTable
          columns={[
            { key: 'severity', label: 'Severity', width: 110, render: (f) => <Badge tone={SEVERITY_TONE[f.severity] || 'neutral'}>{sentence(f.severity)}</Badge> },
            { key: 'checkCode', label: 'Check', width: 200, render: (f) => sentence(f.checkCode) },
            { key: 'message', label: 'Finding', width: 260 },
            { key: 'record', label: 'Record', width: 200, mono: true, render: (f) => `${sentence(f.recordType)} ${f.recordRef || ''}` },
            { key: 'expected', label: 'Expected', width: 100, align: 'right', mono: true },
            { key: 'actual', label: 'Actual', width: 100, align: 'right', mono: true },
          ]}
          rows={findings}
          rowKey={(f, i) => `${f.checkCode}-${i}`}
          stickyHeader={false}
        />
      )}
    </Dialog>
  )
}

export default function IntegrityChecks({ leaf, moduleLabel, parentLabel }) {
  const { showToast } = useStore()
  const [page, setPage] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState(false)
  const [openId, setOpenId] = useState(null)
  const close = useCallback(() => setOpenId(null), [])

  useEffect(() => {
    let cancelled = false
    auditApi
      .listIntegrityRuns({ page, size: PAGE_SIZE })
      .then((res) => { if (!cancelled) setResult(res?.data || null) })
      .catch((e) => !cancelled && showToast('Could not load integrity runs', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [page, refreshKey, showToast])

  async function runNow() {
    setRunning(true)
    try {
      const res = await auditApi.runIntegrityChecks()
      const n = res?.data?.run?.findingsCount ?? res?.data?.findingsCount
      showToast('Integrity checks finished', n == null ? 'See the newest run below.' : `${n} finding${n === 1 ? '' : 's'}.`)
      setPage(0)
      setRefreshKey((k) => k + 1)
    } catch (e) {
      showToast('Could not run integrity checks', e.message, true)
    } finally {
      setRunning(false)
    }
  }

  const items = result?.items || []
  const latest = items[0]

  const columns = [
    { key: 'startedAt', label: 'Started', width: 180, render: (r) => fmtDateTime(r.startedAt) },
    { key: 'trigger', label: 'Trigger', width: 130, render: (r) => sentence(r.trigger) },
    { key: 'triggeredBy', label: 'Run by', width: 160, render: (r) => r.triggeredBy?.name || (r.trigger === 'SCHEDULED' ? 'Nightly schedule' : '—') },
    { key: 'checksRun', label: 'Checks', width: 90, align: 'right', mono: true, render: (r) => fmt(r.checksRun) },
    { key: 'findingsCount', label: 'Findings', width: 100, align: 'right', mono: true, render: (r) => <span style={{ color: r.findingsCount ? 'var(--warning)' : 'var(--success)', fontWeight: 600 }}>{fmt(r.findingsCount)}</span> },
    { key: 'status', label: 'Result', width: 130, render: (r) => <Badge tone={STATUS_TONE[r.status] || 'neutral'}>{sentence(r.status)}</Badge> },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel]}
      title={leaf?.label || 'Integrity Checks'}
      icon={leaf?.icon}
      description="The system checks its own records every night — for example that reserved stock never exceeds stock on hand. Click a run to see what it found, or run the checks now."
      headerActions={<Button iconLeft="play" onClick={runNow} disabled={running}>{running ? 'Running…' : 'Run checks now'}</Button>}
      stats={[
        { label: 'Runs', value: fmt(result?.totalItems || 0) },
        { label: 'Latest run', value: latest ? fmtDateTime(latest.startedAt) : '—' },
        { label: 'Latest findings', value: latest ? fmt(latest.findingsCount) : '—', tone: latest?.findingsCount ? 'negative' : undefined },
      ]}
      columns={columns}
      rows={items.map((r) => ({ ...r, id: r.id }))}
      onRowClick={(r) => setOpenId(r.id)}
      tableTitle="Runs, newest first"
      pagination={{ page, pageCount: result?.totalPages || 0, pageSize: PAGE_SIZE, total: result?.totalItems || 0, onPage: setPage }}
      emptyTitle="No runs yet"
      emptyDescription="Run the checks now, or wait for tonight's scheduled run."
    >
      {loading && <Loader label="Loading runs…" />}
      <RunFindings runId={openId} onClose={close} />
    </ReportShell>
  )
}
