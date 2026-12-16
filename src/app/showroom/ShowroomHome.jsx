// ShowroomHome.jsx
// Landing screen of the showroom view: what this one showroom is, its storage
// areas, and shortcuts to the screens used inside it. The session is already
// switched into this showroom (store.enterShowroom), so every linked screen is
// scoped to it.
import { useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import { Page, Panel, MetaRow, StatRow, Callout } from '../shells/Page.jsx'
import { PageHeader } from '../shells/PageHeader.jsx'
import { useStore } from '../store.jsx'
import { fmt } from '../utils.js'
import { Shortcut } from '../factory/FactoryHome.jsx'
import ShowroomApi from '../../api/ShowroomApi.ts'

const showroomApi = new ShowroomApi()

const SHORTCUTS = [
  { id: 's.receive', view: 's.receive', label: 'Receive Product', icon: 'package-check', description: 'Confirm receipt of stock transferred in' },
  { id: 's.direct', view: 's.direct', label: 'Stock Entry (Direct)', icon: 'square-plus', description: 'Add stock directly at the showroom' },
  { id: 's.adjust', view: 's.adjust', label: 'Quantity Adjustment', icon: 'sliders-horizontal', description: 'Correct showroom stock quantities' },
  { id: 's.cards.group', view: 's.cards', params: { grouped: true }, label: 'Stock/Bin Card', icon: 'layers', description: 'Stock and bin card for this showroom' },
  { id: 's.transfer', view: 's.transfer', label: 'Showroom Transfer', icon: 'arrow-left-right', description: 'Move stock to another showroom' },
  { id: 's.pricelist', view: 's.pricelist', label: 'Price List', icon: 'file-text', description: 'Prices of the products sold here' },
  { id: 's.returns.nondealer', view: 's.returns', params: { dealer: false }, label: 'Returns', icon: 'undo-2', description: 'Process a customer return' },
  { id: 's.compstock', view: 's.compstock', label: 'Comprehensive Stock Report', icon: 'clipboard-list', description: 'Full stock position and value' },
  { id: 's.vat', view: 's.vat', label: 'VAT Report', icon: 'percent', description: 'VAT collected and payable here' },
]

const STATUS_TONE = { ACTIVE: 'success', PENDING: 'warning', SUSPENDED: 'danger' }
const STATUS_LABEL = { ACTIVE: 'Active', PENDING: 'Pending opening', SUSPENDED: 'Suspended' }
const pretty = (s) => String(s || '').toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())

export default function ShowroomHome({ onNavigate }) {
  const { activeShowroom, showToast } = useStore()
  const [showroom, setShowroom] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!activeShowroom?.id) return
    let cancelled = false
    showroomApi
      .retrieveShowroom(activeShowroom.id)
      .then((res) => { if (!cancelled) setShowroom(res?.data || null) })
      .catch((e) => {
        if (cancelled) return
        setFailed(true)
        showToast('Could not load showroom details', e.message, true)
      })
    return () => { cancelled = true }
  }, [activeShowroom?.id, showToast])

  if (!activeShowroom) {
    return (
      <Page>
        <Callout tone="warning" title="No showroom selected">Open a showroom from Showroom › Showroom Register.</Callout>
      </Page>
    )
  }

  const loading = !showroom && !failed
  const s = showroom || activeShowroom
  const areas = showroom?.areas || []
  const unitsOnHand = areas.reduce((n, a) => n + (Number(a.unitsOnHand) || 0), 0)

  return (
    <Page wide>
      <PageHeader
        icon="store"
        title={s.name}
        description="You are working inside this showroom. Every list, report and entry below is limited to it. Use Exit showroom in the sidebar to return to the whole company."
        meta={<Badge tone={STATUS_TONE[s.status] || 'neutral'}>{STATUS_LABEL[s.status] || 'Showroom'}</Badge>}
      />

      {loading && <Loader label="Loading showroom…" />}

      <StatRow stats={[
        { label: 'Branch code', value: s.code || '—' },
        { label: 'Storage areas', value: showroom ? String(areas.length) : '—' },
        { label: 'Units on hand', value: showroom ? fmt(unitsOnHand) : '—', hint: 'across all areas' },
        { label: 'VAT', value: showroom ? (showroom.vatEnabled ? `${Number(showroom.vatRate || 0)}%` : 'Not charged') : '—' },
      ]} />

      <Panel title="Work in this showroom">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 12 }}>
          {SHORTCUTS.map((item) => (
            <Shortcut
              key={item.id}
              item={item}
              onClick={() => onNavigate?.({ id: item.id, view: item.view, params: item.params, label: item.label })}
            />
          ))}
        </div>
      </Panel>

      {showroom && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 16 }}>
          <Panel title="Showroom details">
            <MetaRow label="Address" value={[showroom.streetAddress, showroom.city].filter(Boolean).join(', ') || '—'} />
            <MetaRow label="State" value={showroom.stateName || '—'} />
            <MetaRow label="Manager" value={showroom.managerName || showroom.manager?.name || '—'} />
            <MetaRow label="Phone" value={showroom.phone || '—'} />
            <MetaRow label="Email" value={showroom.email || '—'} />
            <MetaRow label="Opening hours" value={showroom.operatingHours || '—'} />
          </Panel>
          <Panel title="Storage areas">
            {areas.length === 0 ? (
              <div style={{ color: 'var(--text-muted)' }}>No storage areas yet.</div>
            ) : (
              areas.map((a) => (
                <MetaRow
                  key={a.id}
                  label={`${a.name} · ${pretty(a.kind)}${a.id === showroom.defaultReceivingLocation?.id ? ' · receives stock' : ''}${a.id === showroom.defaultSellingLocation?.id ? ' · sells' : ''}`}
                  value={`${fmt(Number(a.unitsOnHand) || 0)} units`}
                  mono
                />
              ))
            )}
          </Panel>
        </div>
      )}
    </Page>
  )
}
