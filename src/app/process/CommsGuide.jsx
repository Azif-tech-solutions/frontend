// import { useState } from 'react'
// import { Badge } from '../../ds/components/core/Badge.jsx'
// import { Button } from '../../ds/components/core/Button.jsx'
// import { Input } from '../../ds/components/forms/Input.jsx'
// import { Select } from '../../ds/components/forms/Select.jsx'
// import { Switch } from '../../ds/components/forms/Switch.jsx'
// import { RegisterShell } from '../shells/RegisterShell.jsx'
// import { FormShell } from '../shells/FormShell.jsx'
// import { Panel, FieldSet, MetaRow, Callout } from '../shells/Page.jsx'
// import { stockGroups } from '../sample.js'
// import { commissionGuide } from '../sampleProcess.js'
// import { money } from '../utils.js'

// const RATE_TYPES = [
//   { value: 'unit', label: 'Per unit' },
//   { value: 'percentage', label: 'Percentage of price' },
// ]

// /** A per-unit rate is a Naira amount; a percentage rate applies to selling price. */
// const effectiveRate = (r) => (r.rateType === 'Percentage' ? (r.price * r.rate) / 100 : r.rate)

// const columns = [
//   { key: 'code', label: 'Code', width: 100, mono: true },
//   { key: 'product', label: 'Finished product', width: 230 },
//   { key: 'group', label: 'Group', width: 150 },
//   { key: 'price', label: 'Selling price', width: 155, align: 'right', mono: true, render: (r) => money(r.price) },
//   {
//     key: 'rateType', label: 'Rate type', width: 150,
//     render: (r) => <Badge tone={r.rateType === 'Percentage' ? 'info' : 'neutral'}>{r.rateType}</Badge>,
//   },
//   {
//     key: 'rate', label: 'Rate', width: 130, align: 'right', mono: true,
//     render: (r) => (r.rateType === 'Percentage' ? `${r.rate.toFixed(1)}%` : money(r.rate)),
//   },
//   { key: 'effectiveRate', label: 'Commission per unit', width: 190, align: 'right', mono: true, render: (r) => money(effectiveRate(r)) },
//   { key: 'effective', label: 'Effective from', width: 150 },
//   {
//     key: 'status', label: 'Status', width: 110,
//     render: (r) => <Badge tone={r.status === 'Active' ? 'success' : 'neutral'}>{r.status}</Badge>,
//   },
// ]

// function RateForm({ crumbs, onBack }) {
//   const [rateType, setRateType] = useState('unit')
//   const [rate, setRate] = useState('')
//   const [price, setPrice] = useState('2400')
//   const [active, setActive] = useState(true)

//   const isPct = rateType === 'percentage'
//   const perUnit = isPct ? ((Number(price) || 0) * (Number(rate) || 0)) / 100 : Number(rate) || 0

//   return (
//     <FormShell
//       crumbs={crumbs}
//       title="Set commission rate"
//       icon="book-open"
//       description="Assign a commission rate to a finished product. Rates defined here drive the monthly commission computed for every authorised dealer."
//       headerActions={<Button variant="ghost" iconLeft="arrow-left" onClick={onBack}>Back to guide</Button>}
//       submitLabel="Save rate"
//       onCancel={onBack}
//       note="Rates apply from their effective date. Changing a rate does not alter commissions already allocated for earlier periods."
//       aside={
//         <>
//           <Panel title="Rate preview">
//             <MetaRow label="Rate type" value={isPct ? 'Percentage of price' : 'Per unit'} />
//             <MetaRow label="Selling price" value={money(Number(price) || 0)} mono />
//             <MetaRow label="Rate entered" value={rate ? (isPct ? `${rate}%` : money(Number(rate))) : '—'} mono />
//             <div style={{ marginTop: 14, padding: '14px 16px', background: 'var(--brand-subtle)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)' }}>
//               <div style={{ font: 'var(--type-eyebrow)', letterSpacing: 'var(--ls-widest)', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Commission per unit</div>
//               <div style={{ marginTop: 8, font: 'var(--fw-bold) var(--text-2xl)/1 var(--font-mono)', fontVariantNumeric: 'tabular-nums', color: 'var(--text-strong)' }}>
//                 {money(perUnit)}
//               </div>
//             </div>
//             {perUnit > 0 && (
//               <div style={{ marginTop: 12, font: 'var(--type-caption)', color: 'var(--text-muted)', lineHeight: 1.6 }}>
//                 A dealer selling 1,000 units would earn <strong style={{ color: 'var(--text-strong)' }}>{money(perUnit * 1000)}</strong> on this product.
//               </div>
//             )}
//           </Panel>

//           <Callout tone="info" icon="calculator">
//             Per-unit rates hold steady as prices move. Percentage rates track the selling price, so commission
//             rises automatically after a price increase.
//           </Callout>
//         </>
//       }
//     >
//       <Panel title="Product & rate">
//         <FieldSet columns={2}>
//           <Select label="Finished product" options={commissionGuide.map((c) => ({ value: c.code, label: `${c.code} · ${c.product}` }))} placeholder="Select product…" />
//           <Select label="Group" options={stockGroups} placeholder="Select group…" />
//           <Input label="Selling price (₦)" type="number" value={price} onChange={(e) => setPrice(e.target.value)} />
//           <Select label="Rate type" options={RATE_TYPES} value={rateType} onChange={(e) => setRateType(e.target.value)} />
//           <Input
//             label={isPct ? 'Rate (%)' : 'Rate per unit (₦)'}
//             type="number"
//             value={rate}
//             onChange={(e) => setRate(e.target.value)}
//             placeholder={isPct ? '2.0' : '45.00'}
//           />
//           <Input label="Effective from" type="date" />
//         </FieldSet>
//         <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
//           <Switch checked={active} onChange={setActive} />
//           <div>
//             <div style={{ font: 'var(--fw-semibold) var(--text-sm)/1.3 var(--font-ui)', color: 'var(--text-strong)' }}>Active</div>
//             <div style={{ font: 'var(--fw-regular) var(--text-xs)/1.4 var(--font-ui)', color: 'var(--text-muted)', marginTop: 2 }}>
//               Inactive products earn no commission in the next allocation run.
//             </div>
//           </div>
//         </div>
//       </Panel>
//     </FormShell>
//   )
// }

// export default function CommsGuide({ leaf, moduleLabel, parentLabel }) {
//   const [mode, setMode] = useState('list')
//   const crumbs = [moduleLabel, parentLabel, leaf?.label].filter(Boolean)

//   if (mode === 'create') return <RateForm crumbs={crumbs} onBack={() => setMode('list')} />

//   const rows = commissionGuide.map((r) => ({ ...r, effectiveRate: effectiveRate(r) }))
//   const active = rows.filter((r) => r.status === 'Active')

//   return (
//     <RegisterShell
//       wide
//       crumbs={[moduleLabel, parentLabel]}
//       title={leaf?.label || 'Comms. Guide'}
//       icon={leaf?.icon}
//       description="Define the commission rate attached to each finished product. These rates are what the Comms Allocator uses to compute what every authorised dealer has earned each month."
//       createLabel="Set rate"
//       onCreate={() => setMode('create')}
//       searchPlaceholder="Search by product code or name…"
//       filters={
//         <>
//           <Select options={stockGroups} placeholder="All groups" style={{ width: 180 }} />
//           <Select options={RATE_TYPES} placeholder="All rate types" style={{ width: 190 }} />
//         </>
//       }
//       stats={[
//         { label: 'Products rated', value: String(rows.length) },
//         { label: 'Active rates', value: String(active.length) },
//         { label: 'Per-unit rates', value: String(rows.filter((r) => r.rateType === 'Per unit').length) },
//         { label: 'Average per unit', value: money(active.reduce((n, r) => n + r.effectiveRate, 0) / active.length) },
//       ]}
//       columns={columns}
//       rows={rows}
//       onRowClick={() => {}}
//       emptyTitle="No commission rates set"
//       emptyDescription="Set a rate against a product to include it in monthly commission runs."
//       footnote="Commission per unit is the resolved Naira amount a dealer earns on one unit sold — the entered rate for per-unit products, or the rate applied to selling price for percentage products."
//     />
//   )
// }


import { useCallback, useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Switch } from '../../ds/components/forms/Switch.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import { ReportTable } from '../../ds/components/data/ReportTable.jsx'
import { RegisterShell } from '../shells/RegisterShell.jsx'
import { FormShell } from '../shells/FormShell.jsx'
import { Panel, FieldSet, MetaRow, Callout, EmptyState } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmtDate, money } from '../utils.js'
import CommunicationApi from '../../api/CommunicationApi.js'
import InventoryApi from '../../api/InventoryApi.js'
import ProcessApi from '../../api/ProcessApi.js'

const communicationApi = new CommunicationApi()
const inventoryApi = new InventoryApi()
const processApi = new ProcessApi()

const PAGE_SIZE = 20

// Restrict the item picker to finished products by setting this to the matching
// ItemTypes value (e.g. 'FINISHED_GOOD'). Left undefined, every stock item is searchable.
const ITEM_TYPE = undefined

const RATE_TYPES = [
  { value: 'PER_UNIT', label: 'Per unit' },
  { value: 'PERCENTAGE', label: 'Percentage of price' },
]

const BENEFICIARY_TYPES = [
  { value: 'DEALER', label: 'Dealers' },
  { value: 'CORRESPONDENT', label: 'Correspondents' },
]

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
]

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

const pretty = (s) =>
  String(s || '')
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')

const today = () => new Date().toISOString().slice(0, 10)
const isPct = (t) => String(t || '').toUpperCase() === 'PERCENTAGE'
const isActive = (s) => String(s || '').toUpperCase() === 'ACTIVE'

/** A per-unit rate is a Naira amount; a percentage rate applies to the selling price. */
const perUnitOf = (rateType, rate, price) => {
  if (!rateType) return null
  return isPct(rateType) ? ((Number(price) || 0) * (Number(rate) || 0)) / 100 : Number(rate) || 0
}

const rateText = (rateType, rate) =>
  isPct(rateType) ? `${(Number(rate) || 0).toFixed(1)}%` : money(Number(rate) || 0)

const textareaStyle = {
  width: '100%',
  padding: '10px 12px',
  resize: 'vertical',
  background: 'var(--surface-card)',
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-control)',
  font: 'var(--fw-regular) var(--text-sm)/1.5 var(--font-ui)',
  color: 'var(--text-strong)',
  outline: 'none',
}

/* ------------------------------------------------------------------ */
/*  Stock item picker — searchable dropdown backed by listStockItems   */
/* ------------------------------------------------------------------ */
function StockItemPicker({ label, value, onChange }) {
  const [open, setOpen] = useState(!value)
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 300)
    return () => clearTimeout(t)
  }, [q])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setLoading(true)
    setError('')
    inventoryApi
      .listStockItems(undefined, ITEM_TYPE, { page: 0, size: 20, q: debounced })
      .then((res) => {
        if (!cancelled) setItems(res?.data?.items || [])
      })
      .catch((e) => {
        if (!cancelled) setError(e.message || 'Could not load items')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [debounced, open])

  const labelStyle = { font: 'var(--type-caption)', color: 'var(--text-muted)', marginBottom: 6 }

  if (value && !open) {
    return (
      <div>
        <div style={labelStyle}>{label}</div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            minHeight: 'var(--field-h)',
            padding: '6px 12px',
            background: 'var(--surface-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-control)',
          }}
        >
          <span style={{ font: 'var(--type-body)', color: 'var(--text-strong)' }}>
            {value.name}
            <span style={{ marginLeft: 8, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
              {value.code}
            </span>
          </span>
          <Button variant="ghost" onClick={() => setOpen(true)}>
            Change
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Input
        label={label}
        placeholder="Search by name, code or barcode…"
        value={q}
        onChange={(e) => setQ(val(e))}
      />
      <div
        style={{
          marginTop: 6,
          maxHeight: 260,
          overflowY: 'auto',
          background: 'var(--surface-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-control)',
        }}
      >
        {loading && <div style={{ padding: 12, color: 'var(--text-muted)' }}>Searching…</div>}
        {!loading && error && <div style={{ padding: 12, color: 'var(--danger)' }}>{error}</div>}
        {!loading && !error && items.length === 0 && (
          <div style={{ padding: 12, color: 'var(--text-muted)' }}>No items found.</div>
        )}
        {!loading &&
          items.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => {
                onChange(it)
                setOpen(false)
                setQ('')
              }}
              style={{
                display: 'flex',
                width: '100%',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '10px 12px',
                textAlign: 'left',
                background: value?.id === it.id ? 'var(--brand-subtle)' : 'transparent',
                border: 'none',
                borderBottom: '1px solid var(--border-subtle)',
                cursor: 'pointer',
                font: 'var(--type-body)',
                color: 'var(--text-strong)',
              }}
            >
              <span>
                {it.name}
                {it.brand && (
                  <span style={{ marginLeft: 8, color: 'var(--text-muted)' }}>{it.brand}</span>
                )}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                {it.code}
                {it.unitOfMeasure?.symbol ? ` · ${it.unitOfMeasure.symbol}` : ''}
              </span>
            </button>
          ))}
      </div>
      {value && (
        <div style={{ marginTop: 6 }}>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Keep {value.name}
          </Button>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Set-rate form                                                      */
/* ------------------------------------------------------------------ */
function RateForm({ crumbs, initial, onBack, onSaved }) {
  const { showToast } = useStore()

  const [item, setItem] = useState(initial?.item || null)
  const [beneficiaryType, setBeneficiaryType] = useState(initial?.beneficiaryType || 'DEALER')
  const [rateType, setRateType] = useState(initial?.rateType || 'PER_UNIT')
  const [rate, setRate] = useState('')
  const [price, setPrice] = useState(initial?.referencePrice ? String(initial.referencePrice) : '')
  const [effectiveFrom, setEffectiveFrom] = useState(today())
  const [active, setActive] = useState(true)
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const pct = isPct(rateType)
  const perUnit = perUnitOf(rateType, rate, price) || 0

  const missing = []
  if (!item) missing.push('Product')
  if (!(Number(rate) > 0)) missing.push('Rate')
  if (pct && Number(rate) > 100) missing.push('Rate cannot exceed 100%')
  if (pct && !(Number(price) > 0)) missing.push('Selling price (needed for a percentage rate)')
  if (!effectiveFrom) missing.push('Effective from')
  const canSubmit = missing.length === 0 && !submitting

  async function submit() {
    if (!canSubmit) return
    setSubmitting(true)
    try {
      await communicationApi.setRate({
        stockItemId: item.id,
        beneficiaryType,
        rateType,
        rate: Number(rate),
        referencePrice: Number(price) || 0,
        effectiveFrom,
        status: active ? 'ACTIVE' : 'INACTIVE',
        note: note.trim(),
      })
      showToast('Rate saved', `${item.name} now earns ${rateText(rateType, rate)} from ${fmtDate(effectiveFrom)}.`)
      onSaved()
    } catch (e) {
      showToast('Could not save rate', e.message, true)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      {submitting && <Loader overlay label="Saving rate…" />}
      <FormShell
        crumbs={crumbs}
        title="Set commission rate"
        icon="book-open"
        description="Assign a commission rate to a finished product. Rates defined here drive the monthly commission computed for every beneficiary."
        headerActions={
          <Button variant="ghost" iconLeft="arrow-left" onClick={onBack}>
            Back to guide
          </Button>
        }
        submitLabel="Save rate"
        onSubmit={submit}
        onCancel={onBack}
        submitDisabled={!canSubmit}
        note="Rates apply from their effective date. Changing a rate does not alter commissions already allocated for earlier periods."
        aside={
          <>
            <Panel title="Rate preview">
              <MetaRow label="Beneficiary" value={pretty(beneficiaryType)} />
              <MetaRow label="Rate type" value={pct ? 'Percentage of price' : 'Per unit'} />
              <MetaRow label="Selling price" value={price ? money(Number(price)) : '—'} mono />
              <MetaRow label="Rate entered" value={rate ? rateText(rateType, rate) : '—'} mono />
              <div
                style={{
                  marginTop: 14,
                  padding: '14px 16px',
                  background: 'var(--brand-subtle)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                <div
                  style={{
                    font: 'var(--type-eyebrow)',
                    letterSpacing: 'var(--ls-widest)',
                    textTransform: 'uppercase',
                    color: 'var(--text-muted)',
                  }}
                >
                  Commission per unit
                </div>
                <div
                  style={{
                    marginTop: 8,
                    font: 'var(--fw-bold) var(--text-2xl)/1 var(--font-mono)',
                    fontVariantNumeric: 'tabular-nums',
                    color: 'var(--text-strong)',
                  }}
                >
                  {money(perUnit)}
                </div>
              </div>
              {perUnit > 0 && (
                <div style={{ marginTop: 12, font: 'var(--type-caption)', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  Someone selling 1,000 units would earn{' '}
                  <strong style={{ color: 'var(--text-strong)' }}>{money(perUnit * 1000)}</strong> on this product.
                </div>
              )}
            </Panel>

            <Callout tone="info" icon="calculator">
              Per-unit rates hold steady as prices move. Percentage rates track the selling price, so commission
              rises automatically after a price increase.
            </Callout>
          </>
        }
      >
        {missing.length > 0 && (
          <Callout
            tone="warning"
            icon="circle-alert"
            title="Complete these to enable “Save rate”"
            style={{ marginBottom: 14 }}
          >
            {missing.join(' · ')}
          </Callout>
        )}

        <Panel title="Product & rate">
          <div style={{ marginBottom: 16 }}>
            <StockItemPicker label="Finished product *" value={item} onChange={setItem} />
          </div>
          <FieldSet columns={2}>
            <Select
              label="Beneficiary"
              options={BENEFICIARY_TYPES}
              value={beneficiaryType}
              onChange={(v) => setBeneficiaryType(val(v))}
            />
            <Select
              label="Rate type"
              options={RATE_TYPES}
              value={rateType}
              onChange={(v) => setRateType(val(v))}
            />
            <Input
              label={pct ? 'Rate (%) *' : 'Rate per unit (₦) *'}
              type="number"
              value={rate}
              onChange={(e) => setRate(val(e))}
              placeholder={pct ? '2.0' : '45.00'}
            />
            <Input
              label={pct ? 'Selling price (₦) *' : 'Selling price (₦)'}
              type="number"
              value={price}
              onChange={(e) => setPrice(val(e))}
              hint="Used to work out commission for percentage rates."
            />
            <Input
              label="Effective from *"
              type="date"
              value={effectiveFrom}
              onChange={(e) => setEffectiveFrom(val(e))}
            />
          </FieldSet>
          <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
            <Switch checked={active} onChange={setActive} />
            <div>
              <div style={{ font: 'var(--fw-semibold) var(--text-sm)/1.3 var(--font-ui)', color: 'var(--text-strong)' }}>
                Active
              </div>
              <div style={{ font: 'var(--fw-regular) var(--text-xs)/1.4 var(--font-ui)', color: 'var(--text-muted)', marginTop: 2 }}>
                Inactive products earn no commission in the next allocation run.
              </div>
            </div>
          </div>
        </Panel>

        <Panel title="Note" description="Optional. Recorded against the rate.">
          <textarea
            rows={3}
            placeholder="Why is this rate being set or changed?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            style={textareaStyle}
          />
        </Panel>
      </FormShell>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Rate history for one product                                       */
/* ------------------------------------------------------------------ */
function RateHistory({ crumbs, row, beneficiaryType, onBack, onSetRate }) {
  const { showToast } = useStore()
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)
  const [editing, setEditing] = useState(null) // future-dated history row being edited
  const [withdrawing, setWithdrawing] = useState(null)
  const [busy, setBusy] = useState(false)

  // Only rates that haven't taken effect yet can be edited or withdrawn.
  const isFuture = (h) => h.effectiveFrom && h.effectiveFrom > today()

  async function withdraw() {
    setBusy(true)
    try {
      await communicationApi.deleteRate(withdrawing.id)
      showToast('Rate withdrawn', `The rate from ${fmtDate(withdrawing.effectiveFrom)} will not take effect.`)
      setWithdrawing(null)
      setReloadKey((k) => k + 1)
    } catch (e) {
      showToast('Could not withdraw rate', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    communicationApi
      .getSingleRateHistory({ stockItemId: row.stockItem?.id, beneficiaryType })
      .then((res) => {
        if (cancelled) return
        const d = res?.data
        // The endpoint returns a list of rate versions; tolerate a single object too
        const list = Array.isArray(d) ? d : d?.items ? d.items : d ? [d] : []
        setHistory(list)
      })
      .catch((e) => {
        if (!cancelled) showToast('Could not load rate history', e.message, true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [row.stockItem?.id, beneficiaryType, showToast, reloadKey])

  const columns = [
    { key: 'effectiveFrom', label: 'Effective from', width: 150, render: (h) => (h.effectiveFrom ? fmtDate(h.effectiveFrom) : '—') },
    { key: 'effectiveTo', label: 'Effective to', width: 150, render: (h) => (h.effectiveTo ? fmtDate(h.effectiveTo) : 'Current') },
    { key: 'rateType', label: 'Rate type', width: 150, render: (h) => pretty(h.rateType) },
    { key: 'rate', label: 'Rate', width: 130, align: 'right', mono: true, render: (h) => rateText(h.rateType, h.rate) },
    { key: 'referencePrice', label: 'Reference price', width: 160, align: 'right', mono: true, render: (h) => money(h.referencePrice || 0) },
    { key: 'setBy', label: 'Set by', width: 180, render: (h) => h.setBy?.name || '—' },
    { key: 'note', label: 'Note', width: 260, render: (h) => h.note || '—' },
    {
      key: 'actions',
      label: '',
      width: 190,
      render: (h) =>
        isFuture(h) ? (
          <div style={{ display: 'flex', gap: 6 }}>
            <Button variant="ghost" size="sm" iconLeft="pencil" onClick={() => setEditing(h)}>Edit</Button>
            <Button variant="ghost" size="sm" iconLeft="x" onClick={() => setWithdrawing(h)}>Withdraw</Button>
          </div>
        ) : null,
    },
  ]

  return (
    <>
      {loading && <Loader overlay label="Loading rate history…" />}
      {editing && (
        <EditRateDialog
          rate={editing}
          price={row.sellingPrice}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); setReloadKey((k) => k + 1) }}
        />
      )}
      <Dialog
        open={!!withdrawing}
        width={440}
        title="Withdraw this future rate?"
        description={withdrawing ? `${rateText(withdrawing.rateType, withdrawing.rate)} from ${fmtDate(withdrawing.effectiveFrom)} will be removed. The rate in force today is unchanged.` : ''}
        onClose={() => !busy && setWithdrawing(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setWithdrawing(null)} disabled={busy}>Keep it</Button>
            <Button variant="danger" iconLeft="x" onClick={withdraw} disabled={busy}>{busy ? 'Withdrawing…' : 'Withdraw rate'}</Button>
          </>
        }
      />
      <FormShell
        wide
        crumbs={crumbs}
        title={`${row.product || row.stockItem?.name} — rate history`}
        icon="book-open"
        description={`${row.code || row.stockItem?.code || ''} · ${pretty(beneficiaryType)} · every rate version set for this product.`}
        submitLabel={null}
        onCancel={onBack}
        headerActions={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button iconLeft="plus" onClick={onSetRate}>
              Set new rate
            </Button>
            <Button variant="ghost" iconLeft="arrow-left" onClick={onBack}>
              Back to guide
            </Button>
          </div>
        }
      >
        <Panel title="History" description="Rates dated after today can still be edited or withdrawn." padding={0}>
          {history.length === 0 && !loading ? (
            <EmptyState
              compact
              icon="book-open"
              title="No rates set yet"
              description="Set a rate to start earning commission on this product."
            />
          ) : (
            <ReportTable
              columns={columns}
              rows={history}
              rowKey={(h, i) => `${h.id || i}`}
              stickyHeader={false}
              style={{ border: 'none', borderRadius: 0 }}
            />
          )}
        </Panel>
      </FormShell>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Edit a future-dated rate (PUT /communication/rates/{id})           */
/* ------------------------------------------------------------------ */
function EditRateDialog({ rate, price, onClose, onSaved }) {
  const { showToast } = useStore()
  const [rateType, setRateType] = useState(rate.rateType || 'PER_UNIT')
  const [value, setValue] = useState(rate.rate != null ? String(rate.rate) : '')
  const [effectiveFrom, setEffectiveFrom] = useState(rate.effectiveFrom || '')
  const [active, setActive] = useState(isActive(rate.status))
  const [note, setNote] = useState(rate.note || '')
  const [saving, setSaving] = useState(false)

  const n = Number(value)
  const err =
    value === '' || !(n >= 0) ? 'Enter a rate'
      : isPct(rateType) && n > 100 ? 'A percentage cannot exceed 100'
      : !effectiveFrom || effectiveFrom <= today() ? 'Effective date must be after today'
      : ''

  async function save() {
    if (err) return
    setSaving(true)
    try {
      await communicationApi.editRate(rate.id, {
        rateType,
        rate: n,
        status: active ? 'ACTIVE' : 'INACTIVE',
        effectiveFrom,
        note: note.trim() || undefined,
      })
      showToast('Rate updated', `${rateText(rateType, n)} from ${fmtDate(effectiveFrom)}`)
      onSaved()
    } catch (e) {
      showToast('Could not update rate', e.message, true)
    } finally {
      setSaving(false)
    }
  }

  const perUnit = perUnitOf(rateType, n, price)
  return (
    <Dialog
      open
      width={500}
      title="Edit future rate"
      description="Only rates that have not taken effect yet can be changed."
      onClose={() => !saving && onClose()}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button iconLeft="check" onClick={save} disabled={saving || !!err}>{saving ? 'Saving…' : 'Save changes'}</Button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Select label="Rate type" options={RATE_TYPES} value={rateType} onChange={(v) => setRateType(val(v))} />
        <Input
          label={isPct(rateType) ? 'Rate (%)' : 'Rate per unit (₦)'}
          type="number"
          value={value}
          onChange={(e) => setValue(val(e))}
          hint={perUnit != null && value !== '' ? `${money(perUnit)} per unit` : undefined}
        />
        <Input label="Effective from" type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(val(e))} error={value !== '' ? err : undefined} />
        <Switch label="Active" checked={active} onChange={setActive} />
        <Input label="Note" hint="Optional" value={note} onChange={(e) => setNote(val(e))} />
      </div>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
/*  Bulk rates (POST /communication/rates/bulk)                        */
/* ------------------------------------------------------------------ */
function BulkRateForm({ crumbs, beneficiaryType: initialType, onBack, onSaved }) {
  const { showToast } = useStore()
  const [beneficiaryType, setBeneficiaryType] = useState(initialType || 'DEALER')
  const [effectiveFrom, setEffectiveFrom] = useState(today())
  const [onlyUnrated, setOnlyUnrated] = useState(false)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  // stockItemId -> { rateType, rate, product }; kept across searches so nothing typed is lost.
  const [entries, setEntries] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => clearTimeout(t)
  }, [searchInput])

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      setLoading(true)
      try {
        const res = await communicationApi.listRates({ beneficiaryType, includeUnrated: true, q: search || undefined, page: 0, size: 100 })
        if (!cancelled) setProducts(res?.data?.items || [])
      } catch (e) {
        if (!cancelled) showToast('Could not load products', e.message, true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    run()
    return () => { cancelled = true }
  }, [beneficiaryType, search, showToast])

  const setEntry = (r, patch) => {
    const id = r.stockItem?.id
    setEntries((prev) => ({
      ...prev,
      [id]: { rateType: r.rateType || 'PER_UNIT', rate: '', product: r.product || r.stockItem?.name, ...prev[id], ...patch },
    }))
  }

  const filled = Object.entries(entries).filter(([, e]) => e.rate !== '' && Number(e.rate) >= 0)
  const bad = filled.find(([, e]) => isPct(e.rateType) && Number(e.rate) > 100)
  const dateErr = !effectiveFrom || effectiveFrom < today() ? 'Effective date cannot be in the past' : ''
  const canSubmit = filled.length > 0 && !bad && !dateErr && !submitting

  async function submit() {
    if (!canSubmit) return
    setSubmitting(true)
    try {
      const res = await communicationApi.setBulkRates({
        beneficiaryType,
        effectiveFrom,
        rows: filled.map(([stockItemId, e]) => ({ stockItemId, rateType: e.rateType, rate: Number(e.rate), status: 'ACTIVE' })),
      })
      const out = res?.data || {}
      const skipped = (out.skipped || []).map((k) => ({ ...k, product: filled[k.row]?.[1]?.product || `Row ${k.row + 1}` }))
      setResult({ created: out.created ?? 0, skipped })
      showToast('Rates saved', `${out.created ?? 0} set${skipped.length ? `, ${skipped.length} skipped` : ''}`)
      if (!skipped.length) onSaved()
      else setEntries({})
    } catch (e) {
      showToast('Could not save rates', e.message, true)
    } finally {
      setSubmitting(false)
    }
  }

  const shown = onlyUnrated ? products.filter((r) => !r.rateType) : products
  const columns = [
    { key: 'code', label: 'Code', width: 110, mono: true },
    { key: 'product', label: 'Product', width: 220 },
    { key: 'current', label: 'Current rate', width: 140, align: 'right', mono: true, render: (r) => (r.rateType ? rateText(r.rateType, r.rate) : '—') },
    {
      key: 'rateType', label: 'New rate type', width: 190,
      render: (r) => (
        <Select
          options={RATE_TYPES}
          value={entries[r.stockItem?.id]?.rateType || r.rateType || 'PER_UNIT'}
          onChange={(v) => setEntry(r, { rateType: val(v) })}
        />
      ),
    },
    {
      key: 'rate', label: 'New rate', width: 150,
      render: (r) => (
        <Input
          type="number"
          placeholder={isPct(entries[r.stockItem?.id]?.rateType || r.rateType) ? '%' : '₦'}
          value={entries[r.stockItem?.id]?.rate ?? ''}
          onChange={(e) => setEntry(r, { rate: val(e) })}
        />
      ),
    },
  ]

  return (
    <FormShell
      wide
      crumbs={crumbs}
      title="Set rates in bulk"
      icon="layers"
      description="Type a new rate against each product you want to change. Products left blank are not touched. Every row takes effect on the same date."
      submitLabel={submitting ? 'Saving…' : `Save ${filled.length || ''} rate${filled.length === 1 ? '' : 's'}`}
      onSubmit={submit}
      onCancel={onBack}
      loading={submitting}
      note={bad ? `${bad[1].product}: a percentage cannot exceed 100` : dateErr || undefined}
    >
      <Panel>
        <FieldSet columns={3}>
          <Select label="Beneficiary" options={BENEFICIARY_TYPES} value={beneficiaryType} onChange={(v) => { setBeneficiaryType(val(v)); setEntries({}) }} />
          <Input label="Effective from" type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(val(e))} error={dateErr || undefined} />
          <Input label="Find products" placeholder="Code or name…" value={searchInput} onChange={(e) => setSearchInput(val(e))} />
        </FieldSet>
        <div style={{ marginTop: 12 }}>
          <Switch label="Only products with no rate yet" checked={onlyUnrated} onChange={setOnlyUnrated} />
        </div>
      </Panel>

      {result && result.skipped.length > 0 && (
        <Callout tone="warning" title={`${result.created} saved, ${result.skipped.length} skipped`}>
          {result.skipped.map((k) => `${k.product}: ${k.reason}`).join(' · ')}
        </Callout>
      )}

      <Panel title={`Products${filled.length ? ` — ${filled.length} to save` : ''}`} padding={0}>
        {loading ? (
          <div style={{ padding: 20, color: 'var(--text-muted)' }}>Loading products…</div>
        ) : shown.length === 0 ? (
          <EmptyState compact icon="package" title="No products match" description="Change the search or switch off the filter." />
        ) : (
          <ReportTable columns={columns} rows={shown} rowKey={(r) => r.stockItem?.id || r.code} stickyHeader={false} style={{ border: 'none', borderRadius: 0 }} />
        )}
      </Panel>
    </FormShell>
  )
}

/* ------------------------------------------------------------------ */
/*  Commission rules by role (ProcessApi)                              */
/* ------------------------------------------------------------------ */
function RoleRules() {
  const { showToast } = useStore()
  const [rules, setRules] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [role, setRole] = useState('')
  const [percentageRate, setPercentageRate] = useState('')
  const [description, setDescription] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await processApi.listCommisionsGuideRulesandRates()
      setRules(res?.data || [])
    } catch (e) {
      showToast('Could not load commission rules', e.message, true)
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    load()
  }, [load])

  const canSave = role.trim() && Number(percentageRate) > 0 && Number(percentageRate) <= 100 && !saving

  async function save() {
    if (!canSave) return
    setSaving(true)
    try {
      await processApi.create_UpdateCommisionsGuideRulesandRates({
        role: role.trim(),
        percentageRate: Number(percentageRate),
        description: description.trim(),
      })
      showToast('Rule saved', `${role.trim()} now earns ${Number(percentageRate)}%.`)
      setRole('')
      setPercentageRate('')
      setDescription('')
      await load()
    } catch (e) {
      showToast('Could not save rule', e.message, true)
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    { key: 'role', label: 'Role', width: 200 },
    { key: 'percentageRate', label: 'Rate', width: 110, align: 'right', mono: true, render: (r) => `${Number(r.percentageRate).toFixed(1)}%` },
    { key: 'description', label: 'Description', width: 360, render: (r) => r.description || '—' },
    {
      key: 'edit',
      label: '',
      width: 100,
      render: (r) => (
        <Button
          variant="ghost"
          onClick={() => {
            setRole(r.role)
            setPercentageRate(String(r.percentageRate))
            setDescription(r.description || '')
          }}
        >
          Edit
        </Button>
      ),
    },
  ]

  return (
    <Panel
      title="Commission rules by role"
      description="Standard percentage commission for each role. Saving a role that already exists updates its rate."
    >
      {loading && <div style={{ color: 'var(--text-muted)', padding: '4px 0 12px' }}>Loading…</div>}
      {rules.length === 0 && !loading ? (
        <div style={{ color: 'var(--text-muted)', marginBottom: 14 }}>No role rules yet.</div>
      ) : (
        <div style={{ marginBottom: 16 }}>
          <ReportTable
            columns={columns}
            rows={rules}
            rowKey={(r) => r.id}
            stickyHeader={false}
          />
        </div>
      )}
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <div style={{ width: 200 }}>
          <Input label="Role" placeholder="e.g. Dealer" value={role} onChange={(e) => setRole(val(e))} />
        </div>
        <div style={{ width: 130 }}>
          <Input
            label="Rate (%)"
            type="number"
            placeholder="5"
            value={percentageRate}
            onChange={(e) => setPercentageRate(val(e))}
          />
        </div>
        <div style={{ flex: 1, minWidth: 240 }}>
          <Input
            label="Description"
            placeholder="What this rate covers"
            value={description}
            onChange={(e) => setDescription(val(e))}
          />
        </div>
        <Button iconLeft="save" onClick={save} disabled={!canSave}>
          {saving ? 'Saving…' : 'Save rule'}
        </Button>
      </div>
    </Panel>
  )
}

/* ------------------------------------------------------------------ */
/*  Main page                                                          */
/* ------------------------------------------------------------------ */
export default function CommsGuide({ leaf, moduleLabel, parentLabel }) {
  const { showToast } = useStore()
  const crumbs = [moduleLabel, parentLabel, leaf?.label].filter(Boolean)

  const [mode, setMode] = useState('list') // list | create | history | bulk
  const [selected, setSelected] = useState(null) // list row for history / prefill

  // List state
  const [rows, setRows] = useState([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalItems, setTotalItems] = useState(0)
  const [summary, setSummary] = useState(null) // whole-list totals from the API
  const [loading, setLoading] = useState(false)

  // Filters
  const [beneficiaryType, setBeneficiaryType] = useState('DEALER')
  const [rateTypeFilter, setRateTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => clearTimeout(t)
  }, [searchInput])

  useEffect(() => {
    setPage(0)
  }, [beneficiaryType, rateTypeFilter, statusFilter, search])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const q = { beneficiaryType, includeUnrated: true, page, size: PAGE_SIZE }
      if (rateTypeFilter) q.rateType = rateTypeFilter
      if (statusFilter) q.status = statusFilter
      if (search) q.q = search
      const res = await communicationApi.listRates(q)
      const paged = res.data
      setRows(paged.items || [])
      setTotalPages(paged.totalPages || 0)
      setTotalItems(paged.totalItems || 0)
      setSummary(paged.summary || null)
    } catch (e) {
      showToast('Could not load commission rates', e.message, true)
    } finally {
      setLoading(false)
    }
  }, [beneficiaryType, rateTypeFilter, statusFilter, search, page, showToast])

  useEffect(() => {
    load()
  }, [load])

  function backToList() {
    setMode('list')
    setSelected(null)
    load()
  }

  if (mode === 'create') {
    return (
      <RateForm
        crumbs={crumbs}
        initial={
          selected
            ? {
                item: {
                  id: selected.stockItem?.id,
                  name: selected.product || selected.stockItem?.name,
                  code: selected.code || selected.stockItem?.code,
                },
                beneficiaryType,
                rateType: selected.rateType || undefined,
                referencePrice: selected.sellingPrice,
              }
            : { beneficiaryType }
        }
        onBack={() => (selected ? setMode('history') : backToList())}
        onSaved={backToList}
      />
    )
  }

  if (mode === 'bulk') {
    return <BulkRateForm crumbs={crumbs} beneficiaryType={beneficiaryType} onBack={backToList} onSaved={backToList} />
  }

  if (mode === 'history' && selected) {
    return (
      <RateHistory
        crumbs={crumbs}
        row={selected}
        beneficiaryType={beneficiaryType}
        onBack={backToList}
        onSetRate={() => setMode('create')}
      />
    )
  }

  const columns = [
    { key: 'code', label: 'Code', width: 100, mono: true },
    { key: 'product', label: 'Finished product', width: 230 },
    { key: 'group', label: 'Group', width: 150, render: (r) => r.group || '—' },
    { key: 'sellingPrice', label: 'Selling price', width: 155, align: 'right', mono: true, render: (r) => money(r.sellingPrice || 0) },
    {
      key: 'rateType',
      label: 'Rate type',
      width: 150,
      render: (r) =>
        r.rateType ? (
          <Badge tone={isPct(r.rateType) ? 'info' : 'neutral'}>{pretty(r.rateType)}</Badge>
        ) : (
          <Badge tone="warning">Not set</Badge>
        ),
    },
    {
      key: 'rate',
      label: 'Rate',
      width: 130,
      align: 'right',
      mono: true,
      render: (r) => (r.rateType ? rateText(r.rateType, r.rate) : '—'),
    },
    {
      key: 'commissionPerUnit',
      label: 'Commission per unit',
      width: 190,
      align: 'right',
      mono: true,
      render: (r) => {
        // The server resolves this; fall back to working it out for older responses.
        const v = r.commissionPerUnit ?? perUnitOf(r.rateType, r.rate, r.sellingPrice)
        return v == null ? '—' : money(v)
      },
    },
    { key: 'effectiveFrom', label: 'Effective from', width: 150, render: (r) => (r.effectiveFrom ? fmtDate(r.effectiveFrom) : '—') },
    {
      key: 'status',
      label: 'Status',
      width: 110,
      render: (r) =>
        r.rateType ? (
          <Badge tone={isActive(r.status) ? 'success' : 'neutral'}>{pretty(r.status)}</Badge>
        ) : (
          '—'
        ),
    },
    {
      key: 'nextChange',
      label: 'Next change',
      width: 220,
      render: (r) =>
        r.nextChange
          ? `${rateText(r.nextChange.rateType, r.nextChange.rate)} from ${fmtDate(r.nextChange.effectiveFrom)}`
          : '—',
    },
  ]

  const rated = rows.filter((r) => r.rateType)
  const activeRated = rated.filter((r) => isActive(r.status))
  const unrated = rows.length - rated.length
  const avgPerUnit = activeRated.length
    ? activeRated.reduce((n, r) => n + (perUnitOf(r.rateType, r.rate, r.sellingPrice) || 0), 0) / activeRated.length
    : 0

  return (
    <>
      {loading && <Loader overlay label="Loading commission rates…" />}
      <RegisterShell
        wide
        crumbs={[moduleLabel, parentLabel]}
        title={leaf?.label || 'Comms. Guide'}
        icon={leaf?.icon}
        description="Define the commission rate attached to each finished product. These rates are what the Comms Allocator uses to compute what every beneficiary has earned each month."
        headerActions={
          <div style={{ display: 'flex', gap: 8 }}>
            <Button variant="secondary" iconLeft="layers" onClick={() => setMode('bulk')}>Bulk set rates</Button>
            <Button iconLeft="plus" onClick={() => { setSelected(null); setMode('create') }}>Set rate</Button>
          </div>
        }
        search={searchInput}
        onSearch={setSearchInput}
        searchPlaceholder="Search by product code or name…"
        pagination={{
          page,
          pageCount: totalPages,
          pageSize: PAGE_SIZE,
          total: totalItems,
          onPage: setPage,
        }}
        filters={
          <>
            <Select
              options={BENEFICIARY_TYPES}
              value={beneficiaryType}
              onChange={(v) => setBeneficiaryType(val(v))}
              style={{ width: 170 }}
            />
            <Select
              options={[{ value: '', label: 'All rate types' }, ...RATE_TYPES]}
              value={rateTypeFilter}
              onChange={(v) => setRateTypeFilter(val(v))}
              style={{ width: 200 }}
            />
            <Select
              options={STATUS_OPTIONS}
              value={statusFilter}
              onChange={(v) => setStatusFilter(val(v))}
              style={{ width: 170 }}
            />
          </>
        }
        stats={
          summary
            ? [
                // Whole-list figures from the server, not just this page.
                { label: 'Products', value: String(totalItems) },
                { label: 'Rated', value: String(summary.productsRated ?? 0), hint: `${summary.activeRates ?? 0} active` },
                {
                  label: 'Not rated',
                  value: String(Math.max(0, totalItems - (summary.productsRated ?? 0))),
                  tone: totalItems - (summary.productsRated ?? 0) > 0 ? 'warning' : undefined,
                  hint: 'Earn no commission',
                },
                { label: 'Average per unit', value: money(summary.averagePerUnit || 0) },
              ]
            : [
                { label: 'Products', value: String(totalItems) },
                { label: 'Rated (this page)', value: String(rated.length) },
                {
                  label: 'Not rated (this page)',
                  value: String(unrated),
                  tone: unrated ? 'warning' : undefined,
                  hint: unrated ? 'Earn no commission' : undefined,
                },
                { label: 'Average per unit (this page)', value: money(avgPerUnit) },
              ]
        }
        columns={columns}
        rows={rows}
        onRowClick={(r) => {
          setSelected(r)
          setMode('history')
        }}
        emptyTitle="No commission rates found"
        emptyDescription="Set a rate against a product to include it in monthly commission runs, or adjust the filters."
        footnote="Commission per unit is the resolved Naira amount earned on one unit sold — the entered rate for per-unit products, or the rate applied to selling price for percentage products. Click a product to see its rate history."
      >
        <RoleRules />
      </RegisterShell>
    </>
  )
}