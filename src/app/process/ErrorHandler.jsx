// import { useState } from 'react'
// import { Badge } from '../../ds/components/core/Badge.jsx'
// import { Icon } from '../../ds/components/core/Icon.jsx'
// import { Input } from '../../ds/components/forms/Input.jsx'
// import { ReportTable } from '../../ds/components/data/ReportTable.jsx'
// import { FormShell } from '../shells/FormShell.jsx'
// import { Panel, FieldSet, MetaRow, Callout } from '../shells/Page.jsx'
// import { productErrors } from '../sampleProcess.js'
// import { fmt } from '../utils.js'

// export default function ErrorHandler({ leaf, moduleLabel, parentLabel }) {
//   const [selectedId, setSelectedId] = useState(productErrors[0].id)
//   const [corrected, setCorrected] = useState({})

//   const item = productErrors.find((e) => e.id === selectedId) || productErrors[0]
//   const value = corrected[item.id] ?? item.suggested
//   const changed = value !== item.current

//   const columns = [
//     { key: 'id', label: 'Flag', width: 100, mono: true },
//     { key: 'code', label: 'Product code', width: 130, mono: true },
//     { key: 'field', label: 'Field', width: 150 },
//     { key: 'current', label: 'Current value', width: 300, render: (e) => <span style={{ color: 'var(--danger)' }}>{e.current}</span> },
//     { key: 'suggested', label: 'Suggested correction', width: 300, render: (e) => <span style={{ color: 'var(--success)' }}>{e.suggested}</span> },
//     { key: 'usedIn', label: 'Records affected', width: 160, align: 'right', mono: true, render: (e) => fmt(e.usedIn) },
//     {
//       key: 'severity', label: 'Type', width: 120,
//       render: (e) => <Badge tone={e.severity === 'Spelling' ? 'warning' : 'info'}>{e.severity}</Badge>,
//     },
//     { key: 'flaggedBy', label: 'Flagged by', width: 180 },
//     { key: 'flagged', label: 'Flagged on', width: 140 },
//   ]

//   return (
//     <FormShell
//       wide
//       crumbs={[moduleLabel, parentLabel]}
//       title={leaf?.label || 'Error Handler'}
//       icon={leaf?.icon}
//       description="Review and correct errors in product information — most often spelling mistakes in names, descriptions and units — so reports, transactions and stock records all carry the right detail."
//       submitLabel="Apply correction"
//       onCancel={() => {}}
//       note="Correcting a value updates the product record everywhere it appears. Historic transactions keep their reference but display the corrected description."
//       aside={
//         <>
//           <Panel title="Correction">
//             <MetaRow label="Flag" value={item.id} mono />
//             <MetaRow label="Product" value={item.code} mono />
//             <MetaRow label="Field" value={item.field} />
//             <MetaRow label="Records affected" value={fmt(item.usedIn)} mono />
//             <MetaRow label="Flagged by" value={item.flaggedBy} />
//             {changed && (
//               <Callout tone="warning" icon="triangle-alert" title={`${fmt(item.usedIn)} records will update`} style={{ marginTop: 14 }}>
//                 This value appears across stock cards, transactions and reports. All of them will show the
//                 corrected text once applied.
//               </Callout>
//             )}
//           </Panel>

//           <Panel title="Outstanding flags">
//             <MetaRow label="Total flagged" value={productErrors.length} mono />
//             <MetaRow label="Spelling" value={productErrors.filter((e) => e.severity === 'Spelling').length} mono />
//             <MetaRow label="Naming" value={productErrors.filter((e) => e.severity === 'Naming').length} mono />
//             <MetaRow label="Records affected" value={fmt(productErrors.reduce((n, e) => n + e.usedIn, 0))} mono />
//           </Panel>
//         </>
//       }
//     >
//       <Panel title="Flagged entries" description="Product records containing suspected errors. Select one to correct it.">
//         <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 10 }}>
//           {productErrors.map((e) => {
//             const on = e.id === selectedId
//             return (
//               <div
//                 key={e.id}
//                 onClick={() => setSelectedId(e.id)}
//                 style={{
//                   display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', cursor: 'pointer',
//                   background: on ? 'var(--brand-subtle)' : 'var(--surface-card)',
//                   border: `1px solid ${on ? 'var(--brand-border)' : 'var(--border-default)'}`,
//                   borderRadius: 'var(--radius-md)', transition: 'var(--transition-control)',
//                 }}
//               >
//                 <Icon name="spell-check" size={16} color={on ? 'var(--brand)' : 'var(--text-subtle)'} />
//                 <div style={{ minWidth: 0, flex: 1 }}>
//                   <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//                     <span style={{ font: 'var(--fw-bold) var(--text-sm)/1.3 var(--font-mono)', color: 'var(--text-strong)' }}>{e.code}</span>
//                     <Badge tone={e.severity === 'Spelling' ? 'warning' : 'info'}>{e.severity}</Badge>
//                   </div>
//                   <div style={{ font: 'var(--type-caption)', color: 'var(--danger)', marginTop: 4, textDecoration: 'line-through' }}>{e.current}</div>
//                   <div style={{ font: 'var(--type-caption)', color: 'var(--text-subtle)', marginTop: 2 }}>
//                     {e.field} · {fmt(e.usedIn)} records
//                   </div>
//                 </div>
//               </div>
//             )
//           })}
//         </div>
//       </Panel>

//       <Panel title="Correct the value" description="The suggested correction is pre-filled. Amend it if the suggestion is not right.">
//         <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginBottom: 16 }}>
//           <div style={{ padding: '14px 16px', background: 'var(--danger-bg)', borderRadius: 'var(--radius-md)' }}>
//             <div style={{ font: 'var(--type-eyebrow)', letterSpacing: 'var(--ls-widest)', textTransform: 'uppercase', color: '#8A1C21' }}>Current value</div>
//             <div style={{ marginTop: 8, font: 'var(--fw-semibold) var(--text-md)/1.4 var(--font-ui)', color: '#8A1C21' }}>{item.current}</div>
//           </div>
//           <div style={{ padding: '14px 16px', background: 'var(--success-bg)', borderRadius: 'var(--radius-md)' }}>
//             <div style={{ font: 'var(--type-eyebrow)', letterSpacing: 'var(--ls-widest)', textTransform: 'uppercase', color: 'var(--accent-green-fg)' }}>Corrected value</div>
//             <div style={{ marginTop: 8, font: 'var(--fw-semibold) var(--text-md)/1.4 var(--font-ui)', color: 'var(--accent-green-fg)' }}>{value}</div>
//           </div>
//         </div>

//         <FieldSet columns={2}>
//           <Input label="Field being corrected" value={item.field} onChange={() => {}} disabled />
//           <Input
//             label="Corrected value"
//             value={value}
//             onChange={(e) => setCorrected((s) => ({ ...s, [item.id]: e.target.value }))}
//             hint="Applies everywhere this product appears."
//           />
//         </FieldSet>
//       </Panel>

//       <Panel title="All flagged entries" padding={0}>
//         <ReportTable
//           columns={columns}
//           rows={productErrors}
//           rowKey={(e) => e.id}
//           onRowClick={(e) => setSelectedId(e.id)}
//           stickyHeader={false}
//           style={{ border: 'none', borderRadius: 0 }}
//         />
//       </Panel>

//       <div style={{ font: 'var(--type-caption)', color: 'var(--text-subtle)', maxWidth: '80ch' }}>
//         Corrections here keep product records clean so reports, transactions and stock cards all reflect accurate
//         product information. Flags raised by the system spell check can be dismissed if the spelling is intentional.
//       </div>
//     </FormShell>
//   )
// }


import { useCallback, useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Switch } from '../../ds/components/forms/Switch.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import { RegisterShell } from '../shells/RegisterShell.jsx'
import { FormShell } from '../shells/FormShell.jsx'
import { Panel, FieldSet, MetaRow, Callout } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDate } from '../utils.js'
import HistoryApi from '../../api/HistoryApi.js'
import InventoryApi from '../../api/InventoryApi.js'

const historyApi = new HistoryApi()
const inventoryApi = new InventoryApi()

const PAGE_SIZE = 20

const STATUS_OPTIONS = [
  { value: 'OPEN', label: 'Open' },
  { value: 'CLOSED', label: 'Closed' },
]

const FIELD_OPTIONS = [
  { value: 'NAME', label: 'Name' },
  { value: 'BRAND', label: 'Brand' },
]

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
const val = (payload) => {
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

const isOpen = (f) => String(f?.status || '').toUpperCase() === 'OPEN'
const isClosed = (f) => String(f?.status || '').toUpperCase() === 'CLOSED'

function FlagBadge({ flag }) {
  if (isOpen(flag)) return <Badge tone="warning">Open</Badge>
  if (flag.appliedValue) return <Badge tone="success">Applied</Badge>
  return <Badge tone="neutral">Dismissed</Badge>
}

/* ------------------------------------------------------------------ */
/*  Stock item picker (same as CommsGuide)                             */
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
      .listStockItems(undefined, undefined, { page: 0, size: 20, q: debounced })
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
/*  Flag detail                                                        */
/* ------------------------------------------------------------------ */
function FlagDetail({ crumbs, flag, onBack, onChanged }) {
  const { showToast } = useStore()
  const [value, setValue] = useState(flag.suggestedValue || '')
  const [busy, setBusy] = useState(false)
  const [dismissOpen, setDismissOpen] = useState(false)
  const [dismissReason, setDismissReason] = useState('')
  const [ignoreToken, setIgnoreToken] = useState(true)

  const closed = isClosed(flag)
  const unchanged = (flag.suggestedValue || '') === (flag.currentValue || '')
  const canApply = !closed && value.trim().length > 0 && value !== flag.currentValue && !busy
  const canDismiss = !closed && dismissReason.trim().length > 0 && !busy

  async function apply() {
    if (!canApply) return
    setBusy(true)
    try {
      await historyApi.applyDataQualityFlag(flag.id, { value: value.trim() })
      showToast('Correction applied', `${flag.entityCode} · ${flag.field} updated`)
      onChanged?.()
    } catch (e) {
      showToast('Could not apply correction', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  async function doDismiss() {
    if (!canDismiss) return
    setBusy(true)
    try {
      await historyApi.dismissDataQualityFlag(flag.id, {
        reason: dismissReason.trim(),
        ignoreToken,
      })
      showToast('Flag dismissed', ignoreToken ? 'The value will not be flagged again.' : flag.ref)
      setDismissOpen(false)
      onChanged?.()
    } catch (e) {
      showToast('Could not dismiss flag', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {busy && <Loader overlay label="Working…" />}
      <FormShell
        crumbs={crumbs}
        title={`${flag.entityCode} — ${flag.field}`}
        icon="spell-check"
        description="Review the flagged value and either apply the correction to the master record or dismiss the flag."
        submitLabel={closed ? null : 'Apply correction'}
        onSubmit={apply}
        onCancel={onBack}
        submitDisabled={!canApply}
        headerActions={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {!closed && (
              <Button variant="secondary" iconLeft="x" onClick={() => setDismissOpen(true)}>
                Dismiss flag
              </Button>
            )}
            <Button variant="ghost" iconLeft="arrow-left" onClick={onBack}>
              Back to flags
            </Button>
          </div>
        }
        note={
          closed
            ? 'This flag is closed. Corrections and dismissals are disabled.'
            : 'Applying updates the master product record. Historic transactions keep their reference but display the corrected description.'
        }
        aside={
          <Panel title="Flag details">
            <MetaRow label="Flag" value={flag.ref || flag.id} mono />
            <MetaRow label="Product code" value={flag.entityCode} mono />
            <MetaRow label="Field" value={pretty(flag.field)} />
            <MetaRow label="Kind" value={pretty(flag.kind) || '—'} />
            <MetaRow label="Status" value={pretty(flag.status)} />
            <MetaRow
              label="Records affected"
              value={flag.recordsAffected == null ? '—' : fmt(flag.recordsAffected)}
              mono
            />
            <MetaRow label="Flagged by" value={flag.flaggedBy || '—'} />
            <MetaRow
              label="Flagged on"
              value={flag.flaggedOn ? fmtDate(flag.flaggedOn) : '—'}
            />
            {flag.appliedValue && (
              <MetaRow label="Applied value" value={flag.appliedValue} />
            )}
          </Panel>
        }
      >
        {closed ? (
          <Callout
            tone="info"
            icon="check-circle-2"
            title={flag.appliedValue ? 'Correction applied' : 'Flag dismissed'}
            style={{ marginBottom: 14 }}
          >
            {flag.appliedValue
              ? `The value was changed to “${flag.appliedValue}” on the master record.`
              : 'No correction was applied. This flag has been closed.'}
          </Callout>
        ) : (
          <Panel title="Correct the value" description="The suggested correction is pre-filled. Amend it if it is not right.">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: 16,
                marginBottom: 16,
              }}
            >
              <div
                style={{
                  padding: '14px 16px',
                  background: 'var(--danger-bg)',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                <div
                  style={{
                    font: 'var(--type-eyebrow)',
                    letterSpacing: 'var(--ls-widest)',
                    textTransform: 'uppercase',
                    color: '#8A1C21',
                  }}
                >
                  Current value
                </div>
                <div
                  style={{
                    marginTop: 8,
                    font: 'var(--fw-semibold) var(--text-md)/1.4 var(--font-ui)',
                    color: '#8A1C21',
                  }}
                >
                  {flag.currentValue || '—'}
                </div>
              </div>
              <div
                style={{
                  padding: '14px 16px',
                  background: 'var(--success-bg)',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                <div
                  style={{
                    font: 'var(--type-eyebrow)',
                    letterSpacing: 'var(--ls-widest)',
                    textTransform: 'uppercase',
                    color: 'var(--accent-green-fg)',
                  }}
                >
                  Corrected value
                </div>
                <div
                  style={{
                    marginTop: 8,
                    font: 'var(--fw-semibold) var(--text-md)/1.4 var(--font-ui)',
                    color: 'var(--accent-green-fg)',
                  }}
                >
                  {value || '—'}
                </div>
              </div>
            </div>

            <FieldSet columns={2}>
              <Input label="Field being corrected" value={pretty(flag.field)} onChange={() => {}} disabled />
              <Input
                label="Corrected value *"
                value={value}
                onChange={(e) => setValue(val(e))}
                hint={
                  unchanged
                    ? 'Same as the current value — change it to apply a correction.'
                    : 'Applies everywhere this product appears.'
                }
              />
            </FieldSet>

            {flag.documentsKeepingOriginal > 0 && (
              <Callout
                tone="warning"
                icon="triangle-alert"
                title={`${fmt(flag.documentsKeepingOriginal)} document${
                  flag.documentsKeepingOriginal === 1 ? '' : 's'
                } will keep the original text`}
                style={{ marginTop: 14 }}
              >
                Historic transactions display the corrected description but keep their original reference.
              </Callout>
            )}
          </Panel>
        )}
      </FormShell>

      <Dialog
        open={dismissOpen}
        title="Dismiss this flag?"
        onClose={() => setDismissOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDismissOpen(false)}>
              Keep open
            </Button>
            <Button onClick={doDismiss} disabled={!canDismiss}>
              Dismiss
            </Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ color: 'var(--text-muted)', font: 'var(--type-body)' }}>
            Dismissing closes the flag without changing the master record. Use this when the spelling is intentional.
          </div>
          <Input
            label="Reason *"
            value={dismissReason}
            onChange={(e) => setDismissReason(val(e))}
            placeholder="Why is this flag being dismissed?"
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Switch checked={ignoreToken} onChange={setIgnoreToken} />
            <div>
              <div
                style={{
                  font: 'var(--fw-semibold) var(--text-sm)/1.3 var(--font-ui)',
                  color: 'var(--text-strong)',
                }}
              >
                Never flag this value again
              </div>
              <div
                style={{
                  font: 'var(--fw-regular) var(--text-xs)/1.4 var(--font-ui)',
                  color: 'var(--text-muted)',
                  marginTop: 2,
                }}
              >
                Adds the value to the ignore-token list so future scans skip it.
              </div>
            </div>
          </div>
        </div>
      </Dialog>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Raise-flag dialog                                                  */
/* ------------------------------------------------------------------ */
function RaiseFlagDialog({ open, onClose, onRaised }) {
  const { showToast } = useStore()
  const [item, setItem] = useState(null)
  const [field, setField] = useState('NAME')
  const [suggestedValue, setSuggestedValue] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) {
      setItem(null)
      setField('NAME')
      setSuggestedValue('')
    }
  }, [open])

  const canSubmit = !!item && !!field && suggestedValue.trim().length > 0 && !busy

  async function submit() {
    if (!canSubmit) return
    setBusy(true)
    try {
      await historyApi.raiseDataQualityFlag({
        entityType: 'STOCK_ITEM',
        entityId: item.id,
        field,
        suggestedValue: suggestedValue.trim(),
      })
      showToast('Flag raised', `${item.name} · ${pretty(field)}`)
      onRaised?.()
      onClose()
    } catch (e) {
      showToast('Could not raise flag', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {busy && <Loader overlay label="Raising flag…" />}
      <Dialog
        open={open}
        title="Raise a data quality flag"
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={!canSubmit}>
              Raise flag
            </Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <StockItemPicker label="Product *" value={item} onChange={setItem} />
          <FieldSet columns={2}>
            <Select
              label="Field *"
              options={FIELD_OPTIONS}
              value={field}
              onChange={(v) => setField(val(v))}
            />
            <Input
              label="Suggested value *"
              value={suggestedValue}
              onChange={(e) => setSuggestedValue(val(e))}
              placeholder="What should this field read?"
            />
          </FieldSet>
          <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', lineHeight: 1.55 }}>
            Manual flags go through the same review flow as the automatic scan and appear in the list of open flags.
          </div>
        </div>
      </Dialog>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Main page                                                          */
/* ------------------------------------------------------------------ */
export default function ErrorHandler({ leaf, moduleLabel, parentLabel }) {
  const { showToast } = useStore()
  const crumbs = [moduleLabel, parentLabel, leaf?.label].filter(Boolean)

  const [mode, setMode] = useState('list') // list | detail
  const [selectedFlag, setSelectedFlag] = useState(null)
  const [raiseOpen, setRaiseOpen] = useState(false)

  // List state
  const [rows, setRows] = useState([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(false)
  const [statusFilter, setStatusFilter] = useState('OPEN')
  const [refreshKey, setRefreshKey] = useState(0)

  // Scan
  const [scanning, setScanning] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await historyApi.listDataQualityFlags({
        entityType: 'STOCK_ITEM',
        status: statusFilter,
        page,
        size: PAGE_SIZE,
      })
      const paged = res.data
      setRows(paged.items || [])
      setTotalPages(paged.totalPages || 0)
      setTotalItems(paged.totalItems || 0)
    } catch (e) {
      showToast('Could not load flags', e.message, true)
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, page, showToast, refreshKey])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    setPage(0)
  }, [statusFilter])

  function backToList() {
    setMode('list')
    setSelectedFlag(null)
    setRefreshKey((k) => k + 1)
  }

  async function runScan() {
    setScanning(true)
    try {
      const res = await historyApi.runDataQualityFlagscan()
      const raised = res?.data?.flagsRaised ?? 0
      showToast(
        'Scan complete',
        raised === 0 ? 'No new flags raised.' : `${raised} new flag${raised === 1 ? '' : 's'} raised.`
      )
      setRefreshKey((k) => k + 1)
    } catch (e) {
      showToast('Scan failed', e.message, true)
    } finally {
      setScanning(false)
    }
  }

  if (mode === 'detail' && selectedFlag) {
    return (
      <FlagDetail
        crumbs={crumbs}
        flag={selectedFlag}
        onBack={backToList}
        onChanged={backToList}
      />
    )
  }

  const columns = [
    { key: 'ref', label: 'Flag', width: 120, mono: true },
    { key: 'entityCode', label: 'Product code', width: 140, mono: true },
    { key: 'field', label: 'Field', width: 110, render: (f) => pretty(f.field) },
    {
      key: 'currentValue',
      label: 'Current value',
      width: 260,
      render: (f) => <span style={{ color: 'var(--danger)' }}>{f.currentValue || '—'}</span>,
    },
    {
      key: 'suggestedValue',
      label: 'Suggested correction',
      width: 260,
      render: (f) => <span style={{ color: 'var(--success)' }}>{f.suggestedValue || '—'}</span>,
    },
    {
      key: 'kind',
      label: 'Type',
      width: 120,
      render: (f) => <Badge tone="info">{pretty(f.kind) || '—'}</Badge>,
    },
    {
      key: 'recordsAffected',
      label: 'Records',
      width: 110,
      align: 'right',
      mono: true,
      render: (f) => (f.recordsAffected == null ? '—' : fmt(f.recordsAffected)),
    },
    { key: 'flaggedBy', label: 'Flagged by', width: 170, render: (f) => f.flaggedBy || '—' },
    {
      key: 'flaggedOn',
      label: 'Flagged on',
      width: 150,
      render: (f) => (f.flaggedOn ? fmtDate(f.flaggedOn) : '—'),
    },
    {
      key: 'status',
      label: 'Status',
      width: 120,
      render: (f) => <FlagBadge flag={f} />,
    },
  ]

  const pageRecords = rows.reduce((n, f) => n + (f.recordsAffected || 0), 0)
  const pageOpen = rows.filter((f) => isOpen(f)).length
  const pageClosed = rows.filter((f) => isClosed(f)).length

  return (
    <>
      {loading && <Loader overlay label="Loading flags…" />}
      <RegisterShell
        wide
        crumbs={[moduleLabel, parentLabel]}
        title={leaf?.label || 'Error Handler'}
        icon={leaf?.icon}
        description="Review and correct errors in product information — most often spelling mistakes in names, brands and descriptions — so reports, transactions and stock records all carry the right detail."
        createLabel="Raise flag"
        onCreate={() => setRaiseOpen(true)}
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
              options={STATUS_OPTIONS}
              value={statusFilter}
              onChange={(v) => setStatusFilter(val(v))}
              style={{ width: 160 }}
            />
            <Button
              variant="secondary"
              iconLeft="refresh-cw"
              onClick={runScan}
              disabled={scanning}
            >
              {scanning ? 'Scanning…' : 'Run scan'}
            </Button>
          </>
        }
        stats={[
          { label: 'Flags', value: String(totalItems) },
          { label: 'Records affected (page)', value: fmt(pageRecords) },
          { label: 'Open (page)', value: String(pageOpen) },
          {
            label: 'Closed (page)',
            value: String(pageClosed),
            tone: pageClosed ? undefined : undefined,
          },
        ]}
        columns={columns}
        rows={rows}
        onRowClick={(f) => {
          setSelectedFlag(f)
          setMode('detail')
        }}
        emptyTitle="No data quality flags"
        emptyDescription="Nothing is flagged in this view. Run a scan or raise a flag manually."
        footnote="Applying a correction updates the master record everywhere it appears. Historic transactions keep their reference but display the corrected description. Dismissed flags close without touching the master record."
      >
        <RaiseFlagDialog
          open={raiseOpen}
          onClose={() => setRaiseOpen(false)}
          onRaised={() => setRefreshKey((k) => k + 1)}
        />
      </RegisterShell>
    </>
  )
}