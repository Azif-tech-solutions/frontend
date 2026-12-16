import { useEffect, useState, useCallback } from 'react'
import { Page, Panel, StatRow } from '../shells/Page.jsx'
import { PageHeader } from '../shells/PageHeader.jsx'
import { Statement } from '../shells/Statement.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import { ExportButton } from '../../ds/components/data/ExportButton.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import { exportStatement } from '../exporting.js'
import { useStore } from '../store.jsx'
import { money, moneyShort } from '../utils.js'
import ReportApi from '../../api/ReportApi.js'

const reportApi = new ReportApi()

const COMPARE_OPTIONS = [
  { value: 'PRIOR_PERIOD', label: 'Prior period' },
  { value: 'SAME_PERIOD_LAST_YEAR', label: 'Same period last year' },
  { value: 'NONE', label: 'No comparison' },
]

const today = () => new Date().toISOString().slice(0, 10)
const startOfMonth = () => {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10)
}

function val(payload) {
  if (payload && typeof payload === 'object') {
    if (payload.target && 'value' in payload.target) return payload.target.value
    if ('value' in payload) return payload.value
  }
  return payload
}

function fmtChange(pct) {
  if (pct == null) return '—'
  const n = Number(pct)
  return `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`
}
function fmtDelta(pct) {
  return pct == null ? undefined : fmtChange(pct)
}
function changeTone(pct, isCost) {
  if (pct == null) return undefined
  if (isCost) return pct <= 0 ? 'positive' : 'negative'
  return pct >= 0 ? 'positive' : 'negative'
}
function mapLines(lines, isCost) {
  return (lines || []).map((l) => ({
    label: l.label,
    note: l.note || undefined,
    values: (l.values || []).map((v) => money(v || 0)),
    change: fmtChange(l.changePct),
    changeTone: changeTone(l.changePct, isCost),
  }))
}

const DEFAULTS = () => ({
  from: startOfMonth(),
  to: today(),
  compare: 'PRIOR_PERIOD',
})

export default function SCIReport({ leaf, moduleLabel, parentLabel }) {
  const { showToast } = useStore()

  const [filters, setFilters] = useState(DEFAULTS)
  const [applied, setApplied] = useState(DEFAULTS)
  const setFilter = (key, value) =>
    setFilters((f) => ({ ...f, [key]: value }))

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const query = {
        scope: 'COMPANY',
        from: applied.from,
        to: applied.to,
        compare: applied.compare,
      }

      const res = await reportApi.getReportSCICredentials(query)
      setData(res.data)
    } catch (e) {
      showToast('Could not load statement', e.message, true)
    } finally {
      setLoading(false)
    }
  }, [applied, showToast])

  useEffect(() => {
    load()
  }, [load])

  const handleGenerate = () => {
    const from = filters.from || startOfMonth()
    const to = filters.to || today()
    if (from > to) {
      showToast(
        'Check the dates',
        '"Period from" must be before "Period to".',
        true
      )
      return
    }
    setApplied({ ...filters, from, to })
  }

  const handleReset = () => {
    const d = DEFAULTS()
    setFilters(d)
    setApplied(d)
  }

  // ── transform response → Statement shape ──────────────
  const statementColumns = data?.columns || ['This period', 'Prior period']
  const statementSections = (data?.sections || []).map((section) => ({
    title: section.title,
    tone: section.cost ? 'negative' : undefined,
    rows: mapLines(section.lines, section.cost),
    subtotal: section.subtotal
      ? {
          label: section.subtotal.label,
          values: (section.subtotal.values || []).map((v) => money(v || 0)),
          change: fmtChange(section.subtotal.changePct),
          changeTone: changeTone(section.subtotal.changePct, section.cost),
        }
      : undefined,
  }))
  const statementResult = data?.result
    ? {
        label: data.result.label,
        note: data.result.note || undefined,
        values: (data.result.values || []).map((v) => money(v || 0)),
        tone: (data.result.values?.[0] || 0) >= 0 ? 'positive' : 'negative',
        change: fmtChange(data.result.changePct),
        changeTone: changeTone(data.result.changePct, false),
      }
    : null

  const s = data?.stats || {}
  const revenueSection = (data?.sections || []).find((x) => x.title === 'Revenue')
  const cosSection = (data?.sections || []).find((x) => x.title === 'Cost of sales')
  const opexSection = (data?.sections || []).find(
    (x) => x.title === 'Operating expenses'
  )

  const stats = data
    ? [
        {
          label: 'Total revenue',
          value: moneyShort(s.totalRevenue || 0),
          delta: fmtDelta(revenueSection?.subtotal?.changePct),
          tone: (s.totalRevenue || 0) >= 0 ? 'positive' : 'negative',
        },
        {
          label: 'Gross profit',
          value: moneyShort(s.grossProfit || 0),
          delta: fmtDelta(cosSection?.subtotal?.changePct),
          tone: (s.grossProfit || 0) >= 0 ? 'positive' : 'negative',
          hint:
            s.grossMarginPct != null
              ? `${Number(s.grossMarginPct).toFixed(1)}% margin`
              : undefined,
        },
        {
          label: 'Operating expenses',
          value: moneyShort(s.operatingExpenses || 0),
          delta: fmtDelta(opexSection?.subtotal?.changePct),
          tone: 'negative',
        },
        {
          label: 'Net profit',
          value: moneyShort(s.netProfit || 0),
          delta: fmtDelta(data.result?.changePct),
          tone: (s.netProfit || 0) >= 0 ? 'positive' : 'negative',
          hint:
            s.netMarginPct != null
              ? `${Number(s.netMarginPct).toFixed(1)}% margin`
              : undefined,
        },
      ]
    : []

  const title = leaf?.label || 'SCI Report'
  const doExport = (format) => {
    if (!data) return
    const count = exportStatement(format, {
      columns: statementColumns,
      sections: statementSections,
      result: statementResult,
      title: `${title} · ${data.period?.from || ''} – ${data.period?.to || ''}`,
    })
    showToast(
      `Exported ${count} row${count === 1 ? '' : 's'}`,
      `${title} · ${format === 'xlsx' ? 'Excel workbook' : 'CSV file'}`
    )
  }

  return (
    <>
      {loading && <Loader overlay label="Loading statement…" />}
      <Page wide>
        <PageHeader
          crumbs={[moduleLabel, parentLabel]}
          title={title}
          icon={leaf?.icon}
          description="Statement of Comprehensive Income for the company as a whole — consolidating revenue, cost of sales, operating expenses, commissions paid and closing stock values into one view of profitability."
          actions={
            <>
              <Button
                variant="secondary"
                iconLeft="printer"
                onClick={() => window.print()}
              >
                Print
              </Button>
              <ExportButton onExport={doExport} />
            </>
          }
        />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            alignItems: 'flex-end',
            padding: 16,
            background: 'var(--surface-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
          }}
        >
          <div style={{ width: 170 }}>
            <Input
              label="Period from"
              type="date"
              value={filters.from}
              onChange={(e) => setFilter('from', val(e))}
            />
          </div>
          <div style={{ width: 170 }}>
            <Input
              label="Period to"
              type="date"
              value={filters.to}
              onChange={(e) => setFilter('to', val(e))}
            />
          </div>
          <div style={{ width: 210 }}>
            <Select
              label="Compare with"
              options={COMPARE_OPTIONS}
              value={filters.compare}
              onChange={(e) => setFilter('compare', val(e))}
            />
          </div>
          <Button iconLeft="search" onClick={handleGenerate}>
            Generate
          </Button>
          <Button variant="ghost" onClick={handleReset}>
            Reset
          </Button>
        </div>

        {data && (
          <>
            <StatRow stats={stats} />
            {statementResult && (
              <Statement
                columns={statementColumns}
                sections={statementSections}
                result={statementResult}
              />
            )}
            <Panel title="Basis of preparation">
              <div
                style={{
                  font: 'var(--type-caption)',
                  color: 'var(--text-muted)',
                  lineHeight: 1.7,
                }}
              >
                {data.basisOfPreparation ||
                  'Prepared from each module’s own records on the accrual basis.'}
              </div>
            </Panel>
          </>
        )}

        {!data && !loading && (
          <Panel title="No data">
            <div
              style={{
                font: 'var(--type-caption)',
                color: 'var(--text-muted)',
              }}
            >
              Adjust the filters and click Generate to load the statement.
            </div>
          </Panel>
        )}
      </Page>
    </>
  )
}
