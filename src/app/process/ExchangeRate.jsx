import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import { Icon } from '../../ds/components/core/Icon.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import { RegisterShell } from '../shells/RegisterShell.jsx'
import { Panel, Callout } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
// Assumption: the exchange-rate methods live in ExchangeRateApi (default export).
// If they are in another API class, change this import and the instance below.
import AccountApi from '../../api/AccountApi.js'
import TenantApi from '../../api/TenantApi.js'

const exchangeRateApi = new AccountApi()
const tenantApi = new TenantApi()

const HISTORY_PAGE_SIZE = 20

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
function val(payload) {
  if (payload == null) return payload
  if (typeof payload === 'object') {
    if (payload.target && 'value' in payload.target) return payload.target.value
    if ('value' in payload) return payload.value
  }
  return payload
}

const rate = (n) =>
  `₦${(Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const fmtDateTime = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
}

const pretty = (s) =>
  String(s || '')
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')

const isCurrent = (f) => String(f || '').toUpperCase() === 'CURRENT'

const sameNum = (a, b) => Number(a) === Number(b)

/* ------------------------------------------------------------------ */
/*  History view — every published rate, filterable                    */
/* ------------------------------------------------------------------ */
function RateHistory({ crumbs, currencies, initialCurrency, onBack }) {
  const { showToast } = useStore()

  const [rows, setRows] = useState([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(false)

  // Filters
  const [currencyFilter, setCurrencyFilter] = useState(initialCurrency || '')
  const [publisherFilter, setPublisherFilter] = useState('')
  const [periodFilter, setPeriodFilter] = useState('')

  // Lookups
  const [publishers, setPublishers] = useState([])
  const [periodPresets, setPeriodPresets] = useState([])

  useEffect(() => {
    let cancelled = false
    // "Published by" dropdown comes from the member list
    tenantApi
      .getTenantMemberList({ page: 0, size: 200 })
      .then((res) => {
        if (cancelled) return
        setPublishers(
          (res?.data?.items || []).map((m) => ({
            value: m.userId,
            label: m.displayName || m.email,
          }))
        )
      })
      .catch(() => {})
    // Period presets come from the history filter metadata
    exchangeRateApi
      .getExchangeRateHistoryFilter()
      .then((res) => {
        if (cancelled) return
        setPeriodPresets(res?.data?.periodPresets || [])
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setPage(0)
  }, [currencyFilter, publisherFilter, periodFilter])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      // Flat query params. If the backend expects its filter syntax
      // (operators like eq / in_period), adapt the mapping here.
      const q = { page, size: HISTORY_PAGE_SIZE }
      if (currencyFilter) q.currencyCode = currencyFilter
      if (publisherFilter) q.publishedBy = publisherFilter
      if (periodFilter) q.period = periodFilter
      const res = await exchangeRateApi.getExchangeRateHistory(q)
      const paged = res.data
      setRows(paged.items || [])
      setTotalPages(paged.totalPages || 0)
      setTotalItems(paged.totalItems || 0)
    } catch (e) {
      showToast('Could not load rate history', e.message, true)
    } finally {
      setLoading(false)
    }
  }, [page, currencyFilter, publisherFilter, periodFilter, showToast])

  useEffect(() => {
    load()
  }, [load])

  const columns = [
    { key: 'publicationRef', label: 'Publication', width: 150, mono: true },
    { key: 'currencyCode', label: 'Currency', width: 110, mono: true },
    {
      key: 'buyRate',
      label: 'Buying rate',
      width: 165,
      align: 'right',
      mono: true,
      render: (r) => rate(r.buyRate),
    },
    {
      key: 'sellRate',
      label: 'Selling rate',
      width: 165,
      align: 'right',
      mono: true,
      render: (r) => rate(r.sellRate),
    },
    {
      key: 'spread',
      label: 'Spread',
      width: 130,
      align: 'right',
      mono: true,
      render: (r) => rate((Number(r.sellRate) || 0) - (Number(r.buyRate) || 0)),
    },
    {
      key: 'publishedAt',
      label: 'Published',
      width: 190,
      render: (r) => fmtDateTime(r.publishedAt),
    },
    {
      key: 'publishedBy',
      label: 'Published by',
      width: 200,
      render: (r) => r.publishedBy?.name || '—',
    },
  ]

  return (
    <>
      {loading && <Loader overlay label="Loading rate history…" />}
      <RegisterShell
        wide
        crumbs={crumbs}
        title="Exchange rate history"
        icon="history"
        description="Every rate ever published, newest first. Filter by currency, publisher or period to audit what applied when."
        headerActions={
          <Button variant="ghost" iconLeft="arrow-left" onClick={onBack}>
            Back to rates
          </Button>
        }
        pagination={{
          page,
          pageCount: totalPages,
          pageSize: HISTORY_PAGE_SIZE,
          total: totalItems,
          onPage: setPage,
        }}
        filters={
          <>
            <Select
              options={[
                { value: '', label: 'All currencies' },
                ...currencies.map((c) => ({ value: c.code, label: `${c.code} · ${c.currency}` })),
              ]}
              value={currencyFilter}
              onChange={(v) => setCurrencyFilter(val(v))}
              style={{ width: 210 }}
            />
            <Select
              options={[{ value: '', label: 'Published by anyone' }, ...publishers]}
              value={publisherFilter}
              onChange={(v) => setPublisherFilter(val(v))}
              style={{ width: 220 }}
            />
            <Select
              options={[
                { value: '', label: 'Any time' },
                ...periodPresets.map((p) => ({ value: p, label: pretty(p) })),
              ]}
              value={periodFilter}
              onChange={(v) => setPeriodFilter(val(v))}
              style={{ width: 190 }}
            />
          </>
        }
        stats={[
          { label: 'Rates published', value: String(totalItems) },
          { label: 'Latest', value: rows[0]?.publishedAt ? fmtDateTime(rows[0].publishedAt) : '—' },
        ]}
        columns={columns}
        rows={rows}
        onRowClick={() => {}}
        emptyTitle="No rates found"
        emptyDescription="Adjust the filters above."
        footnote="Rates are stamped against every transaction valued in foreign currency, so historic records keep the rate that applied at the time."
      />
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Main page                                                          */
/* ------------------------------------------------------------------ */
export default function ExchangeRate({ leaf, moduleLabel, parentLabel }) {
  const { showToast } = useStore()
  const crumbs = [moduleLabel, parentLabel, leaf?.label].filter(Boolean)

  const [mode, setMode] = useState('rates') // rates | history
  const [historyCurrency, setHistoryCurrency] = useState('')

  const [rates, setRates] = useState([])
  const [loading, setLoading] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [edits, setEdits] = useState({}) // `${code}-buy` | `${code}-sell` -> string

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await exchangeRateApi.listExchangeRates()
      setRates(res?.data || [])
    } catch (e) {
      showToast('Could not load exchange rates', e.message, true)
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    load()
  }, [load])

  /* ---- editing / publishing ---- */
  const valueOf = (r, side) => edits[`${r.code}-${side}`] ?? (side === 'buy' ? r.buy : r.sell)

  const drafts = useMemo(
    () =>
      rates.map((r) => {
        const buy = valueOf(r, 'buy')
        const sell = valueOf(r, 'sell')
        const changed = !sameNum(buy, r.buy) || !sameNum(sell, r.sell)
        let error = ''
        if (changed) {
          if (!(Number(buy) > 0) || !(Number(sell) > 0)) error = 'Rates must be greater than zero'
          else if (Number(sell) < Number(buy)) error = 'Selling rate is below the buying rate'
        }
        return { code: r.code, buy, sell, changed, error }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rates, edits]
  )

  const changedDrafts = drafts.filter((d) => d.changed)
  const problems = changedDrafts.filter((d) => d.error)
  const canPublish = changedDrafts.length > 0 && problems.length === 0 && !publishing

  async function publish() {
    if (!canPublish) return
    setPublishing(true)
    try {
      const res = await exchangeRateApi.publishExchangeRate({
        rates: changedDrafts.map((d) => ({
          currencyCode: d.code,
          buyRate: Number(d.buy),
          sellRate: Number(d.sell),
        })),
      })
      const count = res?.data?.rates?.length ?? changedDrafts.length
      showToast(
        'Rates published',
        `${res?.data?.ref ? `${res.data.ref} · ` : ''}${count} currenc${count === 1 ? 'y' : 'ies'} updated.`
      )
      setEdits({})
      await load()
    } catch (e) {
      showToast('Could not publish rates', e.message, true)
    } finally {
      setPublishing(false)
    }
  }

  function openHistory(currencyCode) {
    setHistoryCurrency(currencyCode || '')
    setMode('history')
  }

  if (mode === 'history') {
    return (
      <RateHistory
        crumbs={crumbs}
        currencies={rates}
        initialCurrency={historyCurrency}
        onBack={() => setMode('rates')}
      />
    )
  }

  /* ---- list view ---- */
  const stale = rates.filter((r) => !isCurrent(r.freshness))
  const usd = rates.find((r) => r.code === 'USD') || rates[0]

  const columns = [
    { key: 'code', label: 'Code', width: 90, mono: true },
    { key: 'currency', label: 'Currency', width: 200 },
    { key: 'buy', label: 'Buying rate', width: 165, align: 'right', mono: true, render: (r) => rate(r.buy) },
    { key: 'sell', label: 'Selling rate', width: 165, align: 'right', mono: true, render: (r) => rate(r.sell) },
    {
      key: 'spread',
      label: 'Spread',
      width: 130,
      align: 'right',
      mono: true,
      render: (r) => rate(r.spread ?? (Number(r.sell) || 0) - (Number(r.buy) || 0)),
    },
    {
      key: 'move',
      label: 'Movement',
      width: 165,
      align: 'right',
      mono: true,
      render: (r) =>
        !r.move ? (
          <span style={{ color: 'var(--text-subtle)' }}>No change</span>
        ) : (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              color: r.move > 0 ? 'var(--success)' : 'var(--danger)',
            }}
          >
            <Icon name={r.move > 0 ? 'trending-up' : 'trending-down'} size={12} />
            {r.move > 0 ? '+' : ''}
            {(Number(r.movePct) || 0).toFixed(2)}%
          </span>
        ),
    },
    { key: 'updatedAt', label: 'Last updated', width: 190, render: (r) => fmtDateTime(r.updatedAt) },
    { key: 'updatedBy', label: 'Updated by', width: 160, render: (r) => r.updatedBy?.name || '—' },
    {
      key: 'freshness',
      label: 'Status',
      width: 130,
      render: (r) => (
        <Badge tone={isCurrent(r.freshness) ? 'success' : 'warning'}>
          {isCurrent(r.freshness) ? 'Current' : pretty(r.freshness) || 'Stale'}
        </Badge>
      ),
    },
  ]

  return (
    <>
      {(loading || publishing) && (
        <Loader overlay label={publishing ? 'Publishing rates…' : 'Loading exchange rates…'} />
      )}
      <RegisterShell
        wide
        crumbs={[moduleLabel, parentLabel]}
        title={leaf?.label || 'Exchange Rate'}
        icon={leaf?.icon}
        description="Maintain the daily rate of each foreign currency against the Naira. Rates set here are applied wherever imported costs and foreign-currency transactions are valued."
        headerActions={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button variant="secondary" iconLeft="history" onClick={() => openHistory('')}>
              Rate history
            </Button>
            <Button iconLeft="save" onClick={publish} disabled={!canPublish}>
              {changedDrafts.length > 0
                ? `Publish ${changedDrafts.length} change${changedDrafts.length === 1 ? '' : 's'}`
                : 'Publish today’s rates'}
            </Button>
          </div>
        }
        stats={[
          { label: 'Currencies tracked', value: String(rates.length) },
          { label: 'Updated today', value: String(rates.length - stale.length) },
          {
            label: 'Stale rates',
            value: String(stale.length),
            tone: stale.length ? 'warning' : undefined,
            hint: stale.length ? 'Needs review' : undefined,
          },
          {
            label: `${usd?.code || 'USD'} buying rate`,
            value: usd ? rate(usd.buy) : '—',
            hint: usd
              ? `${usd.move > 0 ? '+' : ''}${(Number(usd.movePct) || 0).toFixed(2)}% on previous`
              : undefined,
          },
        ]}
        columns={columns}
        rows={rates}
        onRowClick={(r) => openHistory(r.code)}
        emptyTitle="No currencies configured"
        emptyDescription="Add a currency to begin maintaining its daily rate."
        footnote="Rates apply from the moment they are published and are stamped against every transaction valued in foreign currency, so historic records keep the rate that applied at the time. Click a currency to see its rate history."
      >
        <Panel
          title="Set today’s rates"
          description="Change the buying and selling rate for any currency, then publish. Only the currencies you change are published."
        >
          {problems.length > 0 && (
            <Callout
              tone="warning"
              icon="circle-alert"
              title="Fix these before publishing"
              style={{ marginBottom: 14 }}
            >
              {problems.map((p) => `${p.code}: ${p.error}`).join(' · ')}
            </Callout>
          )}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 14,
            }}
          >
            {rates.map((r) => {
              const draft = drafts.find((d) => d.code === r.code)
              return (
                <div
                  key={r.code}
                  style={{
                    padding: '14px 16px',
                    background: 'var(--surface-card)',
                    border: `1px solid ${draft?.error ? 'var(--danger)' : 'var(--border-default)'}`,
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                    <span
                      style={{
                        display: 'grid',
                        placeItems: 'center',
                        width: 26,
                        height: 26,
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--surface-sunken)',
                        font: 'var(--fw-bold) var(--text-sm)/1 var(--font-mono)',
                        color: 'var(--text-strong)',
                      }}
                    >
                      {r.symbol}
                    </span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ font: 'var(--fw-bold) var(--text-sm)/1.2 var(--font-ui)', color: 'var(--text-strong)' }}>
                        {r.code}
                      </div>
                      <div style={{ font: 'var(--type-caption)', color: 'var(--text-subtle)' }}>{r.currency}</div>
                    </div>
                    {draft?.changed && <Badge tone="brand">Changed</Badge>}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <Input
                      label="Buy"
                      type="number"
                      value={valueOf(r, 'buy')}
                      onChange={(e) => setEdits((s) => ({ ...s, [`${r.code}-buy`]: val(e) }))}
                    />
                    <Input
                      label="Sell"
                      type="number"
                      value={valueOf(r, 'sell')}
                      onChange={(e) => setEdits((s) => ({ ...s, [`${r.code}-sell`]: val(e) }))}
                    />
                  </div>
                  <div style={{ marginTop: 8, font: 'var(--type-caption)', color: 'var(--text-subtle)' }}>
                    Previous buying rate {rate(r.previousBuy)}
                  </div>
                </div>
              )
            })}
          </div>
          {changedDrafts.length > 0 && (
            <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
              <Button iconLeft="save" onClick={publish} disabled={!canPublish}>
                Publish {changedDrafts.length} change{changedDrafts.length === 1 ? '' : 's'}
              </Button>
              <Button variant="ghost" onClick={() => setEdits({})} disabled={publishing}>
                Discard changes
              </Button>
            </div>
          )}
        </Panel>
      </RegisterShell>
    </>
  )
}