// AccruedCommission.jsx — Process Guide › Commission › Accrued Commission
// What each dealer or correspondent has earned so far in a month, worked out
// live from sales and returns against today's Comms. Guide rates
// (GET /communication/reports/accrued). Nothing is locked until a run is
// calculated in the Comms Allocator, so this is the "where do we stand" view.
import { useEffect, useMemo, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import { ReportTable } from '../../ds/components/data/ReportTable.jsx'
import { ExportButton } from '../../ds/components/data/ExportButton.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { Callout } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { useTableExport } from '../useTableExport.js'
import { fmt, money, moneyShort } from '../utils.js'
import CommunicationApi from '../../api/CommunicationApi.ts'
import { searchLocations } from '../listing.js'

const communicationApi = new CommunicationApi()

const BENEFICIARY_TYPES = [
  { value: 'CORRESPONDENT', label: 'Correspondents' },
  { value: 'DEALER', label: 'Dealers' },
]

const thisMonth = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

const monthLabel = (ym) => {
  if (!ym) return ''
  const [y, m] = ym.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
}

const rateLabel = (l) => {
  if (!l.rateType) return '—'
  return l.rateType === 'PERCENTAGE' ? `${Number(l.unitRate || 0)}%` : `${money(l.unitRate || 0)} / unit`
}

const noRate = (l) => !l.rateType || String(l.eligible || '').toLowerCase() === 'no rate'

const LINE_COLUMNS = [
  { key: 'itemCode', label: 'Code', width: 120, mono: true },
  { key: 'product', label: 'Product', width: 220 },
  { key: 'qtySold', label: 'Sold', width: 90, align: 'right', mono: true, render: (l) => fmt(l.qtySold) },
  { key: 'qtyReturned', label: 'Returned', width: 100, align: 'right', mono: true, render: (l) => fmt(l.qtyReturned) },
  { key: 'netQty', label: 'Net qty', width: 100, align: 'right', mono: true, render: (l) => fmt(l.netQty) },
  { key: 'salesValue', label: 'Sales value', width: 140, align: 'right', mono: true, render: (l) => money(l.salesValue) },
  { key: 'rate', label: 'Rate', width: 130, align: 'right', mono: true, render: rateLabel },
  { key: 'commission', label: 'Commission', width: 140, align: 'right', mono: true, render: (l) => money(l.commission) },
  {
    key: 'eligible', label: 'Eligible', width: 120,
    render: (l) => <Badge tone={noRate(l) ? 'warning' : String(l.eligible).toLowerCase() === 'yes' ? 'success' : 'neutral'}>{l.eligible || '—'}</Badge>,
  },
]

function LinesDialog({ row, period, onClose, onOpenGuide }) {
  const unrated = row.lines.filter(noRate)
  const exportLines = useTableExport({
    columns: LINE_COLUMNS,
    rows: row.lines,
    title: `Accrued commission — ${row.beneficiary?.name} — ${period}`,
    emptyHint: 'No product lines.',
  })
  return (
    <Dialog
      open
      width={1040}
      title={`${row.beneficiary?.name}${row.beneficiary?.code ? ` · ${row.beneficiary.code}` : ''}`}
      description={`${period}${row.region ? ` · ${row.region}` : ''} · ${money(row.commission)} accrued`}
      onClose={onClose}
      footer={
        <>
          <ExportButton onExport={exportLines} />
          <Button variant="secondary" onClick={onClose}>Close</Button>
        </>
      }
    >
      {unrated.length > 0 && (
        <Callout tone="warning" icon="circle-alert" title={`${unrated.length} product${unrated.length === 1 ? '' : 's'} sold with no commission rate`} style={{ marginBottom: 12 }}>
          These lines earn nothing until a rate is set.{' '}
          <Button variant="ghost" size="sm" iconLeft="book-open" onClick={onOpenGuide}>Open Comms. Guide</Button>
        </Callout>
      )}
      <ReportTable columns={LINE_COLUMNS} rows={row.lines} rowKey={(l, i) => `${l.itemCode}-${i}`} stickyHeader={false} />
    </Dialog>
  )
}

export default function AccruedCommission({ leaf, moduleLabel, parentLabel, onNavigate }) {
  const { showToast } = useStore()
  const [beneficiaryType, setBeneficiaryType] = useState('CORRESPONDENT')
  const [periodMonth, setPeriodMonth] = useState(thisMonth())
  const [location, setLocation] = useState(null)
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!periodMonth) return undefined
    let cancelled = false
    const run = async () => {
      setLoading(true)
      try {
        const res = await communicationApi.getAccruedReport({
          beneficiaryType,
          periodMonth,
          locationId: location?.id || undefined,
        })
        if (!cancelled) setReport(res?.data || null)
      } catch (e) {
        if (!cancelled) {
          setReport(null)
          showToast('Could not load accrued commission', e.message, true)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    run()
    return () => { cancelled = true }
  }, [beneficiaryType, periodMonth, location, reloadKey, showToast])

  const rows = useMemo(
    () =>
      (report?.beneficiaries || []).map((b) => {
        const lines = b.lines || []
        return {
          ...b,
          id: b.beneficiary?.id,
          name: b.beneficiary?.name || '—',
          code: b.beneficiary?.code || '',
          products: lines.length,
          units: lines.reduce((n, l) => n + Number(l.netQty || 0), 0),
          salesValue: lines.reduce((n, l) => n + Number(l.salesValue || 0), 0),
          unrated: lines.filter(noRate).length,
        }
      }),
    [report],
  )

  const totalSales = rows.reduce((n, r) => n + r.salesValue, 0)
  const unratedProducts = new Set(rows.flatMap((r) => r.lines.filter(noRate).map((l) => l.itemCode))).size
  const period = monthLabel(report?.periodMonth || periodMonth)
  const who = beneficiaryType === 'DEALER' ? 'Dealer' : 'Correspondent'

  const columns = [
    { key: 'name', label: who, width: 220 },
    { key: 'code', label: 'Code', width: 100, mono: true, render: (r) => r.code || '—' },
    { key: 'region', label: 'Region', width: 150, render: (r) => r.region || '—' },
    { key: 'products', label: 'Products', width: 100, align: 'right', mono: true, render: (r) => fmt(r.products) },
    { key: 'units', label: 'Net units', width: 110, align: 'right', mono: true, render: (r) => fmt(r.units) },
    { key: 'salesValue', label: 'Sales value', width: 150, align: 'right', mono: true, render: (r) => money(r.salesValue) },
    {
      key: 'unrated', label: 'No rate', width: 110,
      render: (r) => (r.unrated ? <Badge tone="warning">{r.unrated} product{r.unrated === 1 ? '' : 's'}</Badge> : '—'),
    },
    { key: 'commission', label: 'Accrued', width: 150, align: 'right', mono: true, render: (r) => money(r.commission) },
  ]

  const openGuide = () => onNavigate?.({ id: 'p.commsguide', view: 'p.commsguide', label: 'Comms. Guide' })
  const openAllocator = () => onNavigate?.({ id: 'p.commsalloc', view: 'p.commsalloc', label: 'Comms Allocator' })

  return (
    <>
      {open && <LinesDialog row={open} period={period} onClose={() => setOpen(null)} onOpenGuide={() => { setOpen(null); openGuide() }} />}
      <ReportShell
        wide
        crumbs={[moduleLabel, parentLabel].filter(Boolean)}
        title={leaf?.label || 'Accrued Commission'}
        icon={leaf?.icon || 'hourglass'}
        description="What every beneficiary has earned so far for the month, worked out live from sales, less returns, at the Comms. Guide rates. Nothing is locked or payable until a run is calculated in the Comms Allocator."
        meta={report ? <Badge tone={report.periodClosed ? 'success' : 'info'}>{report.periodClosed ? 'Period closed' : 'Period still open'}</Badge> : null}
        stats={[
          { label: 'Accrued', value: moneyShort(report?.totalAccrued || 0), hint: period },
          { label: `${who}s earning`, value: fmt(rows.filter((r) => Number(r.commission) > 0).length), hint: `${fmt(rows.length)} with sales` },
          { label: 'Sales value', value: moneyShort(totalSales) },
          { label: 'Products with no rate', value: fmt(unratedProducts), tone: unratedProducts ? 'warning' : undefined, hint: unratedProducts ? 'Earn nothing yet' : undefined },
        ]}
        columns={columns}
        rows={rows}
        tableTitle={`${who}s — ${period}`}
        onRowClick={(r) => setOpen(r)}
        tableActions={
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Segmented options={BENEFICIARY_TYPES} value={beneficiaryType} onChange={setBeneficiaryType} size="sm" />
            <Input label="Month" type="month" value={periodMonth} onChange={(e) => setPeriodMonth(e.target.value)} />
            <SearchableSelect
              label="Location"
              value={location}
              onChange={setLocation}
              fetcher={searchLocations}
              getOptionLabel={(l) => l.label || l.name}
              getOptionValue={(l) => l.id}
              placeholder="All locations"
              width={210}
            />
            <Button variant="ghost" iconLeft="refresh-cw" onClick={() => setReloadKey((k) => k + 1)}>Refresh</Button>
          </div>
        }
        emptyTitle="No commission accrued"
        emptyDescription={`No ${who.toLowerCase()} sales were recorded for ${period}${location ? ' at this location' : ''}.`}
        footnote="Click a row to see the product lines behind the figure. Accrued amounts can change until the month closes, as sales, returns and rates change."
      >
        {loading && <Loader label="Working out accrued commission…" />}
        {report && report.periodClosed && (
          <Callout tone="info" icon="calendar-check" title={`${period} has closed`}>
            These figures are final for the period. Calculate a run in the Comms Allocator to approve and pay them.{' '}
            <Button variant="ghost" size="sm" iconLeft="split" onClick={openAllocator}>Open Comms Allocator</Button>
          </Callout>
        )}
      </ReportShell>
    </>
  )
}
