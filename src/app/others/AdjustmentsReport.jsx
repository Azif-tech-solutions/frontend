import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { Statement } from '../shells/Statement.jsx'
import { Panel } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDate } from '../utils.js'
import InventoryApi from '../../api/InventoryApi.js'
import ShowroomApi from '../../api/ShowroomApi.js'
import TenantApi from '../../api/TenantApi.js'

const inventoryApi = new InventoryApi()
const showroomApi = new ShowroomApi()
const tenantApi = new TenantApi()

const PAGE_SIZE = 20

function val(payload) {
  if (payload == null) return payload
  if (typeof payload === 'object') {
    if (payload.target && 'value' in payload.target) return payload.target.value
    if ('value' in payload) return payload.value
  }
  return payload
}

const pretty = (s) =>
  String(s || '')
    .toLowerCase()
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')

const isPositive = (dir) => /POSITIVE|INCREASE|ADD|UP/i.test(String(dir || ''))
const isNegative = (dir) => /NEGATIVE|DECREASE|REMOVE|DOWN|LOSS/i.test(String(dir || ''))

/* ------------------------------------------------------------------ */
/*  Classify an API filter field                                       */
/* ------------------------------------------------------------------ */
function classifyField(field) {
  const key = String(field.key || '').toLowerCase()
  const lookup = String(field.lookup || '').toLowerCase()
  // Hide OTP and quantity filters
  if (key.includes('otp') || key.includes('quantity') || key.includes('qty')) return 'hidden'
  if (key.includes('approv')) return 'approvedBy'
  if (key.includes('adjust') || key.includes('performed')) return 'adjustedBy'
  if (key.includes('location') || lookup.includes('showroom')) return 'showroom'
  if (key.includes('stockitem') || key.includes('item') || lookup.includes('stockitem'))
    return 'stockItem'
  if (Array.isArray(field.options) && field.options.length > 0) return 'select'
  if (field.type === 'date' || key === 'from' || key === 'to' || key.includes('date')) return 'date'
  return 'text'
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */
export default function AdjustmentsReport({ leaf, moduleLabel, parentLabel, scoped = true }) {
  const { showToast } = useStore()
  const crumbs = [moduleLabel, parentLabel, leaf?.label].filter(Boolean)

  // filter config from the API
  const [filterConfig, setFilterConfig] = useState(null)
  const [loadingConfig, setLoadingConfig] = useState(true)

  // filter values, keyed by field.key
  const [filterValues, setFilterValues] = useState({})
  const [page, setPage] = useState(0)
  const [memberOptions, setMemberOptions] = useState([])

  // report data
  const [rows, setRows] = useState([])
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  /* ---------------------------------------------------------------- */
  /*  Load filter config                                               */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    let cancelled = false
    setLoadingConfig(true)
    inventoryApi
      .listStockAdjustmentReportFilter()
      .then((res) => {
        if (!cancelled) setFilterConfig(res?.data || null)
      })
      .catch((e) => {
        if (!cancelled) showToast('Could not load filters', e.message, true)
      })
      .finally(() => !cancelled && setLoadingConfig(false))
    return () => {
      cancelled = true
    }
  }, [showToast])

  /* ---------------------------------------------------------------- */
  /*  Visible fields (drop OTP / quantity)                             */
  /* ---------------------------------------------------------------- */
  const visibleFields = useMemo(() => {
    const fields = filterConfig?.fields || []
    return fields.filter((f) => {
      const kind = classifyField(f)
      if (kind === 'hidden') return false
      // skip fields with no usable metadata
      if (kind === 'text' && !f.type) return false
      return true
    })
  }, [filterConfig])

  /* ---------------------------------------------------------------- */
  /*  Load members once for the regular "Adjusted by" dropdown         */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    let cancelled = false
    tenantApi
      .getTenantMemberList({ page: 0, size: 100 })
      .then((res) => {
        if (cancelled) return
        const opts = (res?.data?.items || []).map((m) => ({
          value: m.userId,
          label: m.displayName || m.email || m.userId,
        }))
        setMemberOptions(opts)
      })
      .catch(() => {
        /* silent — dropdown just stays empty */
      })
    return () => {
      cancelled = true
    }
  }, [])

  /* ---------------------------------------------------------------- */
  /*  Searchable dropdown fetchers                                     */
  /* ------------------------------------------------------------------ */
  const fetchShowrooms = useCallback(async ({ q }) => {
    const res = await showroomApi.listShowrooms({ page: 0, size: 50, q: q || undefined })
    return (res?.data?.items || []).map((s) => ({ id: s.id, name: s.name, code: s.code }))
  }, [])

  const showroomKey = filterConfig?.fields?.find((f) => classifyField(f) === 'showroom')?.key
  const showroomId = filterValues[showroomKey]?.id

  const fetchStockItems = useCallback(
    async ({ q }) => {
      if (!showroomId) throw new Error('Pick a showroom first')
      // locationId must be the UUID of the selected showroom
      const res = await inventoryApi.listStockItems(showroomId, null, {
        page: 0,
        size: 20,
        q: q || undefined,
      })
      return (res?.data?.items || []).map((i) => ({ id: i.id, name: i.name, code: i.code }))
    },
    [showroomId]
  )

  const fetchMembers = useCallback(async ({ q }) => {
    const res = await tenantApi.getTenantMemberList({ page: 0, size: 20, q: q || undefined })
    return (res?.data?.items || []).map((m) => ({
      id: m.userId,
      name: m.displayName || m.email || m.userId,
      code: m.role?.name,
    }))
  }, [])

  /* ---------------------------------------------------------------- */
  /*  Load report                                                      */
  /* ---------------------------------------------------------------- */
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const q = { page, size: PAGE_SIZE }
      Object.entries(filterValues).forEach(([k, v]) => {
        if (v == null || v === '') return
        if (typeof v === 'object') q[k] = v.id ?? v.value
        else q[k] = v
      })
      const res = await inventoryApi.listStockAdjustmentReport(q)
      const d = res?.data
      setRows(d?.items || [])
      setTotalItems(d?.totalItems || 0)
      setTotalPages(d?.totalPages || 0)
    } catch (e) {
      showToast('Could not load adjustments', e.message, true)
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterValues, page, showToast, refreshKey])

  useEffect(() => {
    load()
  }, [load])

  /* ---------------------------------------------------------------- */
  /*  Helpers                                                          */
  /* ---------------------------------------------------------------- */
  const setFilter = (key, value) => {
    setFilterValues((v) => {
      const next = { ...v, [key]: value }
      if (key === showroomKey) {
        filterConfig.fields
          .filter((f) => classifyField(f) === 'stockItem')
          .forEach((f) => delete next[f.key])
      }
      return next
    })
    setPage(0)
  }

  function clearFilters() {
    setFilterValues({})
    setPage(0)
  }

  /* ---------------------------------------------------------------- */
  /*  Aggregates                                                       */
  /* ---------------------------------------------------------------- */
  const positive = rows.filter((r) => isPositive(r.direction))
  const negative = rows.filter((r) => isNegative(r.direction))
  const upQty = positive.reduce((n, r) => n + Math.abs(Number(r.quantity) || 0), 0)
  const downQty = negative.reduce((n, r) => n + Math.abs(Number(r.quantity) || 0), 0)
  const net = upQty - downQty

  const byReason = useMemo(() => {
    return Object.values(
      rows.reduce((acc, r) => {
        const key = r.reason || 'Unspecified'
        acc[key] ||= { label: key, qty: 0, count: 0 }
        acc[key].qty += Math.abs(Number(r.quantity) || 0)
        acc[key].count += 1
        return acc
      }, {})
    ).sort((a, b) => b.qty - a.qty)
  }, [rows])

  const suspicious = rows.filter((r) => /theft|loss/i.test(String(r.reason || '')))

  /* ---------------------------------------------------------------- */
  /*  Columns                                                          */
  /* ---------------------------------------------------------------- */
  const columns = [
    {
      key: 'at',
      label: 'Date',
      width: 130,
      render: (r) => (r.at ? fmtDate(r.at) : '—'),
    },
    { key: 'ref', label: 'Reference', width: 120, mono: true, render: (r) => r.ref || '—' },
    ...(scoped
      ? []
      : [
          {
            key: 'location',
            label: 'Showroom',
            width: 180,
            render: (r) => r.location?.name || r.rootLocationName || '—',
          },
        ]),
    {
      key: 'stockItem',
      label: 'Product',
      width: 260,
      render: (r) => (
        <div>
          <div>{r.stockItem?.name || '—'}</div>
          {r.stockItem?.code && (
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-muted)',
                fontSize: 12,
              }}
            >
              {r.stockItem.code}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'direction',
      label: 'Direction',
      width: 130,
      render: (r) => {
        const pos = isPositive(r.direction)
        return (
          <Badge tone={pos ? 'success' : 'danger'}>
            {pos ? 'Positive' : 'Negative'}
          </Badge>
        )
      },
    },
    {
      key: 'quantity',
      label: 'Quantity',
      width: 150,
      align: 'right',
      mono: true,
      render: (r) => {
        const pos = isPositive(r.direction)
        const n = Math.abs(Number(r.quantity) || 0)
        return (
          <div>
            <span style={{ color: pos ? 'var(--success)' : 'var(--danger)' }}>
              {pos ? '+' : '−'}
              {fmt(n)}
            </span>
            {r.newQuantity != null && (
              <div
                style={{
                  font: 'var(--type-caption)',
                  color: 'var(--text-muted)',
                  marginTop: 2,
                }}
              >
                → {fmt(r.newQuantity)}
              </div>
            )}
          </div>
        )
      },
    },
    { key: 'unit', label: 'Unit', width: 110, render: (r) => r.unit || '—' },
    { key: 'reason', label: 'Reason', width: 230, render: (r) => r.reason || '—' },
    { key: 'note', label: 'Note', width: 260, render: (r) => r.note || '—' },
    {
      key: 'otp',
      label: 'OTP',
      width: 100,
      render: (r) => (
        <Badge tone={r.otpVerified ? 'success' : 'neutral'}>
          {r.otpVerified ? 'Verified' : '—'}
        </Badge>
      ),
    },
    {
      key: 'performedBy',
      label: 'Adjusted by',
      width: 170,
      render: (r) => r.performedBy?.name || '—',
    },
  ]

  /* ---------------------------------------------------------------- */
  /*  Render a filter field                                            */
  /* ---------------------------------------------------------------- */
  function renderField(field) {
    const kind = classifyField(field)
    const value = filterValues[field.key] ?? ''

    if (kind === 'showroom') {
      return (
        <SearchableSelect
          key={field.key}
          label={field.label}
          value={value || null}
          onChange={(v) => setFilter(field.key, v)}
          fetcher={fetchShowrooms}
          getOptionLabel={(o) => o.name}
          getOptionValue={(o) => o.id}
          placeholder="All showrooms"
          width={220}
        />
      )
    }

    if (kind === 'stockItem') {
      return (
        <SearchableSelect
          key={field.key}
          label={field.label}
          value={value || null}
          onChange={(v) => setFilter(field.key, v)}
          fetcher={fetchStockItems}
          getOptionLabel={(o) => o.name}
          getOptionValue={(o) => o.id}
          placeholder="All items"
          width={240}
        />
      )
    }

    if (kind === 'adjustedBy') {
      return (
        <Select
          key={field.key}
          label={field.label}
          options={[{ value: '', label: 'Anyone' }, ...memberOptions]}
          value={value || ''}
          onChange={(v) => setFilter(field.key, val(v))}
          style={{ width: 200 }}
        />
      )
    }

    if (kind === 'approvedBy') {
      return (
        <SearchableSelect
          key={field.key}
          label={field.label}
          value={value || null}
          onChange={(v) => setFilter(field.key, v)}
          fetcher={fetchMembers}
          getOptionLabel={(o) => o.name}
          getOptionValue={(o) => o.id}
          placeholder="Anyone"
          width={220}
        />
      )
    }

    if (kind === 'select') {
      return (
        <Select
          key={field.key}
          label={field.label}
          options={[{ value: '', label: 'All' }, ...field.options]}
          value={value || ''}
          onChange={(v) => setFilter(field.key, val(v))}
          style={{ width: 180 }}
        />
      )
    }

    if (kind === 'date') {
      return (
        <Input
          key={field.key}
          label={field.label}
          type="date"
          value={value || ''}
          onChange={(e) => setFilter(field.key, val(e) || '')}
          style={{ width: 160 }}
        />
      )
    }

    return (
      <Input
        key={field.key}
        label={field.label}
        value={value || ''}
        onChange={(e) => setFilter(field.key, val(e))}
        style={{ width: 200 }}
      />
    )
  }

  /* ---------------------------------------------------------------- */
  /*  Render                                                           */
  /* ---------------------------------------------------------------- */
  return (
    <>
      {loading && <Loader overlay label="Loading adjustments…" />}
      <ReportShell
        wide
        crumbs={[moduleLabel, parentLabel]}
        title={
          leaf?.label ||
          (scoped ? 'Adjustments — Showroom Report' : 'Adjustments — General Report')
        }
        icon={leaf?.icon}
        description={
          scoped
            ? 'Every stock adjustment made within the selected showroom, positive and negative, with the quantity, product, date and the reason given for each.'
            : 'Every stock adjustment made across all showrooms, consolidated into a single view without scoping to any one branch.'
        }
        filters={[]}
        filterValues={{}}
        onFilterChange={() => {}}
        stats={[
          { label: 'Adjustments made', value: String(totalItems) },
          { label: 'Quantity added', value: fmt(upQty), delta: `${positive.length} entries` },
          {
            label: 'Quantity removed',
            value: fmt(downQty),
            tone: 'negative',
            delta: `${negative.length} entries`,
          },
          {
            label: 'Net effect',
            value: `${net >= 0 ? '+' : '−'}${fmt(Math.abs(net))}`,
          },
        ]}
        columns={columns}
        rows={rows}
        totals={{
          ref: 'Net',
          quantity: `${net >= 0 ? '+' : '−'}${fmt(Math.abs(net))}`,
        }}
        tableTitle={scoped ? 'Adjustments' : 'Adjustments across all showrooms'}
        emptyTitle="No adjustments in this period"
        emptyDescription="Widen the date range or clear the filters, then generate again."
        footnote="Every adjustment is logged with its reason, a timestamp and the identity of the person who made it. Only Stock Keepers, or an equivalently authorised role, may adjust stock."
      >
        {/* Filters */}
        <Panel
          title="Filters"
          description="Narrow the adjustments shown below. Filters come from the report definition."
        >
          {loadingConfig && (
            <div style={{ color: 'var(--text-muted)' }}>Loading filters…</div>
          )}
          {!loadingConfig && visibleFields.length === 0 && (
            <div style={{ color: 'var(--text-muted)' }}>No filters available.</div>
          )}
          {!loadingConfig && visibleFields.length > 0 && (
            <div
              style={{
                display: 'flex',
                gap: 12,
                flexWrap: 'wrap',
                alignItems: 'flex-end',
              }}
            >
              {visibleFields.map((f) => renderField(f))}
              <Button variant="ghost" onClick={clearFilters}>
                Clear
              </Button>
            </div>
          )}
        </Panel>

        {/* By-reason breakdown */}
        {rows.length > 0 && (
          <Statement
            columns={['Quantity']}
            sections={[
              {
                title: 'Adjustments by reason',
                rows: byReason.map((r) => ({
                  label: r.label,
                  note: `${r.count} adjustment${r.count === 1 ? '' : 's'}`,
                  values: [fmt(r.qty)],
                })),
                subtotal: { label: 'Total units adjusted', values: [fmt(upQty + downQty)] },
              },
            ]}
            result={{
              label: 'Net stock effect',
              note: suspicious.length
                ? `${suspicious.length} adjustment${
                    suspicious.length === 1 ? '' : 's'
                  } cited suspected theft or loss and should be reviewed against the Violations History.`
                : 'No adjustments in this period cited suspected theft or loss.',
              values: [`${net >= 0 ? '+' : '−'}${fmt(Math.abs(net))}`],
              tone: net >= 0 ? 'positive' : 'negative',
            }}
          />
        )}

        {/* Pagination */}
        {totalPages > 0 && (
          <div
            style={{
              marginTop: 12,
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Button
              variant="secondary"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              Previous
            </Button>
            <span style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>
              Page {page + 1} of {totalPages} · {totalItems} entries
            </span>
            <Button
              variant="secondary"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </ReportShell>
    </>
  )
}
