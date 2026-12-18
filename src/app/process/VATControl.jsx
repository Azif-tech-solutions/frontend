// import { useState } from 'react'
// import { Badge } from '../../ds/components/core/Badge.jsx'
// import { Button } from '../../ds/components/core/Button.jsx'
// import { Input } from '../../ds/components/forms/Input.jsx'
// import { Switch } from '../../ds/components/forms/Switch.jsx'
// import { RegisterShell } from '../shells/RegisterShell.jsx'
// import { Panel, Callout } from '../shells/Page.jsx'
// import { vatSettings } from '../sampleProcess.js'

// export default function VATControl({ leaf, moduleLabel, parentLabel }) {
//   const [settings, setSettings] = useState(
//     Object.fromEntries(vatSettings.map((v) => [v.code, { rate: String(v.rate), enabled: v.enabled }]))
//   )

//   const update = (code, patch) =>
//     setSettings((s) => ({ ...s, [code]: { ...s[code], ...patch } }))

//   const rows = vatSettings.map((v) => ({ ...v, ...settings[v.code] }))
//   const enabled = rows.filter((r) => r.enabled)
//   const rates = new Set(enabled.map((r) => r.rate))

//   const columns = [
//     { key: 'code', label: 'Branch code', width: 130, mono: true },
//     { key: 'showroom', label: 'Showroom', width: 230 },
//     { key: 'registration', label: 'VAT registration', width: 190, mono: true },
//     {
//       key: 'rate', label: 'VAT rate', width: 130, align: 'right', mono: true,
//       render: (r) => (r.enabled ? `${Number(r.rate).toFixed(1)}%` : <span style={{ color: 'var(--text-subtle)' }}>—</span>),
//     },
//     {
//       key: 'enabled', label: 'VAT collection', width: 160,
//       render: (r) => <Badge tone={r.enabled ? 'success' : 'neutral'}>{r.enabled ? 'Enabled' : 'Disabled'}</Badge>,
//     },
//     { key: 'effective', label: 'Effective from', width: 150 },
//     { key: 'updatedBy', label: 'Last updated by', width: 170 },
//   ]

//   return (
//     <RegisterShell
//       wide
//       crumbs={[moduleLabel, parentLabel]}
//       title={leaf?.label || 'VAT Control'}
//       icon={leaf?.icon}
//       description="Manage VAT settings for each showroom — set the applicable rate, and enable or disable collection where business or regulatory requirements call for it."
//       headerActions={<Button iconLeft="save">Save VAT settings</Button>}
//       searchPlaceholder="Search by showroom or branch code…"
//       stats={[
//         { label: 'Showrooms configured', value: String(rows.length) },
//         { label: 'VAT enabled', value: String(enabled.length) },
//         { label: 'VAT disabled', value: String(rows.length - enabled.length), tone: rows.length - enabled.length ? 'warning' : undefined },
//         { label: 'Distinct rates', value: String(rates.size), hint: rates.size === 1 ? 'Uniform across branches' : 'Varies by branch' },
//       ]}
//       columns={columns}
//       rows={rows}
//       emptyTitle="No showrooms configured"
//       emptyDescription="Register a showroom before configuring its VAT settings."
//       footnote="VAT is calculated and applied at the rate configured here for the relevant showroom. A showroom with collection disabled charges no output VAT and reports zero on its VAT report."
//     >
//       <Panel title="Configure by showroom" description="Set the rate and switch collection on or off for each branch.">
//         <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
//           {vatSettings.map((v) => {
//             const s = settings[v.code]
//             return (
//               <div
//                 key={v.code}
//                 style={{
//                   padding: '16px 18px', background: 'var(--surface-card)',
//                   border: `1px solid ${s.enabled ? 'var(--border-default)' : 'var(--border-subtle)'}`,
//                   borderRadius: 'var(--radius-md)', opacity: s.enabled ? 1 : 0.75,
//                 }}
//               >
//                 <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 14 }}>
//                   <div style={{ minWidth: 0, flex: 1 }}>
//                     <div style={{ font: 'var(--fw-bold) var(--text-sm)/1.3 var(--font-ui)', color: 'var(--text-strong)' }}>{v.showroom}</div>
//                     <div style={{ font: 'var(--type-caption)', color: 'var(--text-subtle)', marginTop: 3 }}>
//                       {v.code} · {v.registration}
//                     </div>
//                   </div>
//                   <Switch checked={s.enabled} onChange={(on) => update(v.code, { enabled: on })} />
//                 </div>

//                 <Input
//                   label="VAT rate (%)"
//                   type="number"
//                   value={s.rate}
//                   onChange={(e) => update(v.code, { rate: e.target.value })}
//                   disabled={!s.enabled}
//                   suffix="%"
//                   hint={s.enabled ? `Applied to every sale at ${v.showroom}.` : 'Collection is switched off for this branch.'}
//                 />

//                 <div style={{ marginTop: 12 }}>
//                   <Badge tone={s.enabled ? 'success' : 'neutral'}>
//                     {s.enabled ? `Collecting at ${Number(s.rate || 0).toFixed(1)}%` : 'Not collecting'}
//                   </Badge>
//                 </div>
//               </div>
//             )
//           })}
//         </div>
//       </Panel>

//       {rows.length - enabled.length > 0 && (
//         <Callout tone="warning" icon="percent" title={`${rows.length - enabled.length} showroom has VAT collection disabled`}>
//           {rows.filter((r) => !r.enabled).map((r) => r.showroom).join(', ')} will charge no output VAT on sales.
//           Confirm this matches the branch's regulatory position before trading begins.
//         </Callout>
//       )}
//     </RegisterShell>
//   )
// }
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Switch } from '../../ds/components/forms/Switch.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import { RegisterShell } from '../shells/RegisterShell.jsx'
import { Callout, Panel } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmtDate } from '../utils.js'
import AccountApi from '../../api/AccountApi.js'
import ShowroomApi from '../../api/ShowroomApi.js'

const accountApi = new AccountApi()
const showroomApi = new ShowroomApi()

const todayIso = () => new Date().toISOString().slice(0, 10)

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

const kindLabel = (k) => {
  const v = String(k || '').toUpperCase()
  if (v === 'SHOWROOM') return 'Showroom'
  if (v === 'FACTORY') return 'Factory'
  return pretty(k) || '—'
}

/* ------------------------------------------------------------------ */
/*  Company / tenant VAT categories                                    */
/* ------------------------------------------------------------------ */
function TenantVatCategoriesPanel({ showToast }) {
  const [catalog, setCatalog] = useState([])     // system categories
  const [active, setActive] = useState(new Set())
  const [original, setOriginal] = useState(new Set())
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [catalogRes, tenantRes] = await Promise.all([
        accountApi.getVatCategories(),
        accountApi.listTenantVatCategories(),
      ])
      const list = Array.isArray(catalogRes) ? catalogRes : []
      setCatalog(list)

      const activeCodes = new Set(
        (tenantRes || [])
          .filter((t) => (t.active ?? t.isActive))
          .map((t) => t.vatCategory?.code)
          .filter(Boolean)
      )
      setActive(activeCodes)
      setOriginal(new Set(activeCodes))
    } catch (e) {
      showToast('Could not load VAT categories', e.message, true)
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    load()
  }, [load])

  function toggle(code) {
    setActive((cur) => {
      const next = new Set(cur)
      if (next.has(code)) next.delete(code)
      else next.add(code)
      return next
    })
  }

  const dirty = (() => {
    if (active.size !== original.size) return true
    for (const c of active) if (!original.has(c)) return true
    return false
  })()

  async function save() {
    if (!dirty || saving) return
    setSaving(true)
    try {
      await accountApi.setTenantVatCategories({
        vatCategoryCodes: Array.from(active),
      })
      showToast(
        'VAT categories updated',
        `${active.size} categor${active.size === 1 ? 'y' : 'ies'} active`
      )
      setOriginal(new Set(active))
    } catch (e) {
      showToast('Could not save VAT categories', e.message, true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Panel
      title="Company VAT categories"
      description="Choose which VAT categories this tenant uses. Saving replaces the active set for the whole company — individual locations then apply these to their sales."
    >
      {loading && <div style={{ color: 'var(--text-muted)' }}>Loading categories…</div>}
      {!loading && catalog.length === 0 && (
        <div style={{ color: 'var(--text-muted)' }}>No VAT categories available.</div>
      )}
      {!loading && catalog.length > 0 && (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 12,
              marginBottom: 16,
            }}
          >
            {catalog.map((c) => {
              const code = c.code
              const on = active.has(code)
              return (
                <div
                  key={c.id || code}
                  style={{
                    padding: '12px 14px',
                    background: 'var(--surface-card)',
                    border: `1px solid ${on ? 'var(--border-default)' : 'var(--border-subtle)'}`,
                    borderRadius: 'var(--radius-md)',
                    opacity: on ? 1 : 0.72,
                  }}
                >
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          font: 'var(--fw-semibold) var(--text-sm)/1.3 var(--font-ui)',
                          color: 'var(--text-strong)',
                        }}
                      >
                        {c.name || code}
                      </div>
                      <div
                        style={{
                          font: 'var(--type-caption)',
                          color: 'var(--text-muted)',
                          marginTop: 3,
                        }}
                      >
                        {code} · {Number(c.rate || 0).toFixed(2)}%
                        {c.inputVatRecoverable ? ' · recoverable' : ''}
                      </div>
                    </div>
                    <Switch checked={on} onChange={() => toggle(code)} />
                  </div>
                  {c.description && (
                    <div
                      style={{
                        font: 'var(--type-caption)',
                        color: 'var(--text-subtle)',
                        marginTop: 8,
                        lineHeight: 1.55,
                      }}
                    >
                      {c.description}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <Button iconLeft="save" onClick={save} disabled={!dirty || saving}>
              {saving ? 'Saving…' : dirty ? 'Save categories' : 'Saved'}
            </Button>
            <span style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>
              {active.size} of {catalog.length} active
            </span>
          </div>
        </>
      )}
    </Panel>
  )
}

/* ------------------------------------------------------------------ */
/*  Main page                                                          */
/* ------------------------------------------------------------------ */
export default function VATControl({ leaf, moduleLabel, parentLabel }) {
  const { showToast, factories } = useStore()
  const crumbs = [moduleLabel, parentLabel, leaf?.label].filter(Boolean)

  // list state
  const [loading, setLoading] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [locations, setLocations] = useState([])
  const [disabledCount, setDisabledCount] = useState(0)
  const [kindFilter, setKindFilter] = useState('')
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')

  // showrooms for the dropdown
  const [showrooms, setShowrooms] = useState([])

  // edit dialog
  const [editOpen, setEditOpen] = useState(false)
  const [editRow, setEditRow] = useState(null)
  const [editLocationId, setEditLocationId] = useState('')
  const [editRate, setEditRate] = useState('')
  const [editRegistration, setEditRegistration] = useState('')
  const [editEffectiveFrom, setEditEffectiveFrom] = useState(todayIso())
  const [editNote, setEditNote] = useState('')
  const [saving, setSaving] = useState(false)

  // history dialog
  const [historyRow, setHistoryRow] = useState(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [history, setHistory] = useState([])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await accountApi.listLocationsVatConfig()
      setLocations(res?.locations || [])
      setDisabledCount(res?.disabledCount || 0)
    } catch (e) {
      showToast('Could not load VAT settings', e.message, true)
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  useEffect(() => {
    let cancelled = false
    showroomApi
      .listShowrooms({ status: ['ACTIVE'] })
      .then((res) => !cancelled && setShowrooms(res?.data?.items || []))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300)
    return () => clearTimeout(t)
  }, [search])

  const locationOptions = useMemo(
    () => [
      ...factories.map((f) => ({
        value: `FACTORY:${f.id}`,
        label: `Factory · ${f.name}`,
        kind: 'FACTORY',
        id: f.id,
      })),
      ...showrooms.map((s) => ({
        value: `SHOWROOM:${s.id}`,
        label: `Showroom · ${s.name}`,
        kind: 'SHOWROOM',
        id: s.id,
      })),
    ],
    [factories, showrooms]
  )

  const rows = useMemo(
    () =>
      locations.map((l) => ({
        id: l.location.id,
        code: l.location.code,
        name: l.location.name,
        kind: l.location.kind,
        registration: l.registration || '',
        rate: l.rate || 0,
        enabled: !!l.enabled,
        effectiveFrom: l.effectiveFrom,
        updatedBy: l.updatedBy,
        scheduled: l.scheduled || null,
      })),
    [locations]
  )

  const kinds = useMemo(() => {
    const set = new Set(rows.map((r) => r.kind).filter(Boolean))
    return Array.from(set)
  }, [rows])

  const visibleRows = rows.filter((r) => {
    if (kindFilter && r.kind !== kindFilter) return false
    if (debounced) {
      const q = debounced.toLowerCase()
      const hay = `${r.name || ''} ${r.code || ''}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const enabledRows = visibleRows.filter((r) => r.enabled)
  const distinctRates = new Set(enabledRows.map((r) => Number(r.rate)))

  function openConfigure(row = null) {
    setEditRow(row)
    if (row) {
      setEditLocationId(`${String(row.kind).toUpperCase()}:${row.id}`)
      setEditRate(String(row.rate ?? ''))
      setEditRegistration(row.registration || '')
      setEditEffectiveFrom(row.effectiveFrom ? row.effectiveFrom.slice(0, 10) : todayIso())
      setEditNote('')
    } else {
      setEditLocationId('')
      setEditRate('')
      setEditRegistration('')
      setEditEffectiveFrom(todayIso())
      setEditNote('')
    }
    setEditOpen(true)
  }

  function closeEdit() {
    if (saving) return
    setEditOpen(false)
    setEditRow(null)
  }

  const selectedLocationObj = locationOptions.find((o) => o.value === editLocationId)
  const targetLocationId = editRow ? editRow.id : selectedLocationObj?.id

  async function doSave() {
    if (!targetLocationId) {
      showToast('Location required', 'Pick a factory or showroom first.', true)
      return
    }
    const rateNum = Number(editRate)
    if (!(rateNum >= 0) || rateNum > 100) {
      showToast('Invalid rate', 'VAT rate must be between 0 and 100.', true)
      return
    }
    if (!editRegistration.trim()) {
      showToast('Registration required', 'Enter the VAT registration number.', true)
      return
    }
    if (!editEffectiveFrom) {
      showToast('Effective date required', 'Pick when this change takes effect.', true)
      return
    }

    setSaving(true)
    try {
      await accountApi.updateLocationVAT(targetLocationId, {
        vatEnabled: true,
        vatRate: rateNum,
        vatRegistrationNumber: editRegistration.trim(),
        effectiveFrom: editEffectiveFrom,
        note: editNote.trim(),
      })
      const label = editRow?.name || selectedLocationObj?.label || 'Location'
      showToast(
        'VAT settings updated',
        `${label} · ${rateNum.toFixed(2)}% from ${fmtDate(editEffectiveFrom)}`
      )
      setEditOpen(false)
      setEditRow(null)
      setRefreshKey((k) => k + 1)
    } catch (e) {
      showToast('Could not save VAT settings', e.message, true)
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    if (!historyRow) return
    let cancelled = false
    setHistoryLoading(true)
    setHistory([])
    accountApi
      .getLocationVATHHistory(historyRow.id)
      .then((res) => {
        if (!cancelled) setHistory(Array.isArray(res) ? res : [])
      })
      .catch((e) => {
        if (!cancelled) showToast('Could not load VAT history', e.message, true)
      })
      .finally(() => {
        if (!cancelled) setHistoryLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [historyRow, showToast])

  const columns = [
    { key: 'code', label: 'Branch code', width: 130, mono: true, render: (r) => r.code || '—' },
    { key: 'name', label: 'Location', width: 220 },
    {
      key: 'kind',
      label: 'Type',
      width: 120,
      render: (r) => (
        <Badge tone={String(r.kind).toUpperCase() === 'SHOWROOM' ? 'info' : 'neutral'}>
          {kindLabel(r.kind)}
        </Badge>
      ),
    },
    {
      key: 'registration',
      label: 'VAT registration',
      width: 180,
      mono: true,
      render: (r) => r.registration || '—',
    },
    {
      key: 'rate',
      label: 'VAT rate',
      width: 170,
      align: 'right',
      mono: true,
      render: (r) => (
        <div>
          <div>
            {r.enabled ? (
              `${Number(r.rate).toFixed(2)}%`
            ) : (
              <span style={{ color: 'var(--text-subtle)' }}>—</span>
            )}
          </div>
          {r.scheduled && (
            <div
              style={{
                font: 'var(--type-caption)',
                color: 'var(--text-muted)',
                marginTop: 2,
              }}
            >
              → {Number(r.scheduled.rate || 0).toFixed(2)}% on{' '}
              {r.scheduled.effectiveFrom ? fmtDate(r.scheduled.effectiveFrom) : '—'}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'enabled',
      label: 'VAT collection',
      width: 150,
      render: (r) => (
        <Badge tone={r.enabled ? 'success' : 'neutral'}>
          {r.enabled ? 'Enabled' : 'Disabled'}
        </Badge>
      ),
    },
    {
      key: 'effectiveFrom',
      label: 'Effective from',
      width: 140,
      render: (r) => (r.effectiveFrom ? fmtDate(r.effectiveFrom) : '—'),
    },
    {
      key: 'updatedBy',
      label: 'Last updated by',
      width: 170,
      render: (r) => r.updatedBy?.name || '—',
    },
    {
      key: 'actions',
      label: '',
      width: 170,
      render: (r) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation()
              openConfigure(r)
            }}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation()
              setHistoryRow(r)
            }}
          >
            History
          </Button>
        </div>
      ),
    },
  ]

  return (
    <>
      {loading && <Loader overlay label="Loading VAT settings…" />}
      <RegisterShell
        wide
        crumbs={[moduleLabel, parentLabel]}
        title={leaf?.label || 'VAT Control'}
        icon={leaf?.icon}
        description="Set which VAT categories the company uses, and configure the applicable rate, registration number and effective date for each factory and showroom."
        createLabel="Configure location"
        onCreate={() => openConfigure(null)}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search by location or branch code…"
        filters={
          <Select
            options={[
              { value: '', label: 'All locations' },
              ...kinds.map((k) => ({ value: k, label: kindLabel(k) })),
            ]}
            value={kindFilter}
            onChange={(v) => setKindFilter(val(v))}
            style={{ width: 200 }}
          />
        }
        stats={[
          { label: 'Locations configured', value: String(rows.length) },
          { label: 'VAT enabled', value: String(enabledRows.length) },
          {
            label: 'VAT disabled',
            value: String(visibleRows.length - enabledRows.length),
            tone: visibleRows.length - enabledRows.length ? 'warning' : undefined,
          },
          {
            label: 'Distinct rates',
            value: String(distinctRates.size),
            hint: distinctRates.size === 1 ? 'Uniform across branches' : 'Varies by branch',
          },
        ]}
        columns={columns}
        rows={visibleRows}
        onRowClick={() => {}}
        emptyTitle="No VAT settings configured"
        emptyDescription="Configure a factory or showroom to set its VAT rate."
        footnote="VAT is calculated at the rate configured here for the relevant location. A location with collection disabled charges no output VAT on sales. Click a row to edit its settings or view its history."
      >
        {/* 1) Company-wide VAT categories */}
        <TenantVatCategoriesPanel showToast={showToast} />

        {/* 2) Warning when any location has VAT off */}
        {disabledCount > 0 && (
          <Callout
            tone="warning"
            icon="percent"
            title={`${disabledCount} location${disabledCount === 1 ? '' : 's'} have VAT collection disabled`}
          >
            These locations charge no output VAT on sales. Confirm this matches the branch's
            regulatory position.
          </Callout>
        )}

        {/* 3) Configure / edit location dialog */}
        <Dialog
          open={editOpen}
          title={editRow ? `Edit VAT — ${editRow.name}` : 'Configure location VAT'}
          onClose={closeEdit}
          footer={
            <>
              <Button variant="secondary" onClick={closeEdit} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={doSave} disabled={saving}>
                {saving ? 'Saving…' : 'Save settings'}
              </Button>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {editRow ? (
              <div>
                <div
                  style={{
                    font: 'var(--type-label)',
                    color: 'var(--text-strong)',
                    marginBottom: 6,
                  }}
                >
                  Location
                </div>
                <div
                  style={{
                    minHeight: 'var(--field-h)',
                    padding: '8px 12px',
                    background: 'var(--surface-sunken)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-control)',
                    font: 'var(--type-body)',
                    color: 'var(--text-strong)',
                  }}
                >
                  {kindLabel(editRow.kind)} · {editRow.name}
                  {editRow.code ? ` (${editRow.code})` : ''}
                </div>
              </div>
            ) : (
              <Select
                label="Location *"
                options={locationOptions}
                value={editLocationId}
                onChange={(v) => setEditLocationId(val(v))}
                placeholder={
                  locationOptions.length
                    ? 'Pick a factory or showroom…'
                    : 'No factories or showrooms registered'
                }
                disabled={locationOptions.length === 0}
              />
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Input
                label="VAT rate (%) *"
                type="number"
                value={editRate}
                onChange={(e) => setEditRate(val(e))}
                placeholder="7.5"
                hint="Applied to every sale at this location."
              />
              <Input
                label="Effective from *"
                type="date"
                value={editEffectiveFrom}
                onChange={(e) => setEditEffectiveFrom(val(e))}
              />
            </div>

            <Input
              label="VAT registration number *"
              value={editRegistration}
              onChange={(e) => setEditRegistration(val(e))}
              placeholder="e.g. NG-1234567890"
              hint="Printed on tax documents for this branch."
            />

            <Input
              label="Note"
              value={editNote}
              onChange={(e) => setEditNote(val(e))}
              placeholder="Why is this change being made?"
            />
          </div>
        </Dialog>

        {/* 4) History dialog */}
        <Dialog
          open={!!historyRow}
          title={historyRow ? `VAT history — ${historyRow.name}` : 'VAT history'}
          onClose={() => !historyLoading && setHistoryRow(null)}
          footer={
            <Button onClick={() => setHistoryRow(null)} disabled={historyLoading}>
              Close
            </Button>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {historyLoading && (
              <div style={{ color: 'var(--text-muted)' }}>Loading history…</div>
            )}
            {!historyLoading && history.length === 0 && (
              <div style={{ color: 'var(--text-muted)' }}>No history yet.</div>
            )}
            {!historyLoading &&
              history.map((h) => (
                <div
                  key={h.id}
                  style={{
                    padding: '12px 14px',
                    background: 'var(--surface-sunken)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 10,
                      flexWrap: 'wrap',
                      alignItems: 'center',
                    }}
                  >
                    <div
                      style={{
                        font: 'var(--fw-semibold) var(--text-sm)/1.3 var(--font-ui)',
                        color: 'var(--text-strong)',
                      }}
                    >
                      {Number(h.rate || 0).toFixed(2)}% ·{' '}
                      {h.enabled ? 'Enabled' : 'Disabled'}
                    </div>
                    <Badge
                      tone={
                        String(h.state).toUpperCase() === 'CURRENT' ? 'success' : 'neutral'
                      }
                    >
                      {pretty(h.state) || '—'}
                    </Badge>
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      font: 'var(--type-caption)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    Effective {h.effectiveFrom ? fmtDate(h.effectiveFrom) : '—'}
                    {h.registration ? ` · Reg ${h.registration}` : ''}
                    {h.updatedBy?.name ? ` · by ${h.updatedBy.name}` : ''}
                    {h.createdAt ? ` · recorded ${fmtDate(h.createdAt)}` : ''}
                  </div>
                  {h.note && (
                    <div
                      style={{
                        marginTop: 6,
                        font: 'var(--type-body)',
                        color: 'var(--text-strong)',
                      }}
                    >
                      {h.note}
                    </div>
                  )}
                </div>
              ))}
          </div>
        </Dialog>
      </RegisterShell>
    </>
  )
}