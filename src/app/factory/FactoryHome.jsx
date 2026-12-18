// FactoryHome.jsx
// Landing screen of the factory view: what this one factory is, a few counts,
// and shortcuts to the screens used inside it. The session is already switched
// into this factory (store.enterFactory), so every linked screen is scoped to it.
import { useEffect, useState } from 'react'
import { Icon } from '../../ds/components/core/Icon.jsx'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Page, Panel, MetaRow, StatRow, Callout } from '../shells/Page.jsx'
import { PageHeader } from '../shells/PageHeader.jsx'
import { useStore } from '../store.jsx'
import InventoryApi from '../../api/InventoryApi.ts'

const inventoryApi = new InventoryApi()

const SHORTCUTS = [
  { id: 'f.register', view: 'f.register', label: 'Stock Register', icon: 'package', description: 'Register finished products and raw materials' },
  { id: 'f.refill.finished', view: 'f.refill.finished', label: 'Refill — Finished Product', icon: 'package-plus', description: 'Record incoming finished product' },
  { id: 'f.refill.raw', view: 'f.refill.raw', label: 'Refill — Raw Material', icon: 'package-plus', description: 'Record incoming raw material' },
  { id: 'f.cards.single', view: 'f.cards.single', label: 'Stock/Bin Card', icon: 'layers', description: 'One product’s stock and bin card' },
  { id: 'f.adjust', view: 'f.adjust', label: 'Quantity Adjustment', icon: 'sliders-horizontal', description: 'Correct stock quantities with a reason' },
  { id: 'f.transfer', view: 'f.transfer', label: 'Stock Transfer', icon: 'truck', description: 'Send stock to another factory or showroom' },
  { id: 'f.recipes.production', view: 'f.recipes.production', label: 'Recipe Production', icon: 'book-open', description: 'Run production against a recipe' },
  { id: 'f.compstock', view: 'f.compstock', label: 'Comprehensive Stock Report', icon: 'clipboard-list', description: 'Full stock position and value' },
  { id: 'f.movement', view: 'f.movement', label: 'Stock Movement Report', icon: 'arrow-left-right', description: 'All in/out movements over a period' },
]

const STATUS_TONE = { ACTIVE: 'success', PENDING: 'warning', SUSPENDED: 'danger' }

export function Shortcut({ item, onClick }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        textAlign: 'left', cursor: 'pointer', appearance: 'none', width: '100%',
        display: 'flex', alignItems: 'flex-start', gap: 12, padding: 16,
        background: 'var(--surface-card)',
        border: `1px solid ${hover ? 'var(--brand)' : 'var(--border-default)'}`,
        borderRadius: 'var(--radius-card)', boxShadow: hover ? 'var(--shadow-md)' : 'var(--shadow-xs)',
        transition: 'box-shadow var(--dur-normal) var(--ease-standard), border-color var(--dur-fast) var(--ease-standard)',
      }}
    >
      <span style={{ display: 'grid', placeItems: 'center', width: 34, height: 34, flex: '0 0 auto', borderRadius: 'var(--radius-lg)', background: 'var(--brand-subtle)' }}>
        <Icon name={item.icon} size={17} color="var(--brand)" />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', font: 'var(--fw-semibold) var(--text-sm)/1.3 var(--font-ui)', color: 'var(--text-strong)' }}>{item.label}</span>
        <span style={{ display: 'block', marginTop: 4, font: 'var(--type-caption)', color: 'var(--text-muted)' }}>{item.description}</span>
      </span>
    </button>
  )
}

export default function FactoryHome({ onNavigate }) {
  const { activeFactory, factories } = useStore()
  // Full record (address, phone, VAT…) from the factory list; activeFactory only holds id/name/code.
  const factory = factories.find((f) => f.id === activeFactory?.id) || activeFactory
  const [counts, setCounts] = useState({ finished: null, raw: null })

  useEffect(() => {
    if (!factory?.id) return
    let cancelled = false
    const total = (res) => res?.data?.totalItems ?? res?.data?.items?.length ?? 0
    Promise.all([
      inventoryApi.listStockItems(factory.id, 'FINISHED_PRODUCT', { size: 1 }).then(total).catch(() => null),
      inventoryApi.listStockItems(factory.id, 'RAW_MATERIAL', { size: 1 }).then(total).catch(() => null),
    ]).then(([finished, raw]) => { if (!cancelled) setCounts({ finished, raw }) })
    return () => { cancelled = true }
  }, [factory?.id])

  if (!factory) {
    return (
      <Page>
        <Callout tone="warning" title="No factory selected">Open a factory from Factory › Setup › Factories.</Callout>
      </Page>
    )
  }

  const show = (v) => (v == null ? '—' : String(v))

  return (
    <Page wide>
      <PageHeader
        icon="factory"
        title={factory.name}
        description="You are working inside this factory. Every list, report and entry below is limited to it. Use Exit factory in the sidebar to return to the whole company."
        meta={<Badge tone={STATUS_TONE[factory.status] || 'neutral'}>{factory.status || 'Factory'}</Badge>}
      />

      <StatRow stats={[
        { label: 'Factory code', value: factory.code || '—' },
        { label: 'Finished products', value: show(counts.finished), hint: 'registered here' },
        { label: 'Raw materials', value: show(counts.raw), hint: 'registered here' },
        { label: 'VAT', value: factory.vatEnabled ? `${Number(factory.vatRate || 0)}%` : 'Not charged' },
      ]} />

      <Panel title="Work in this factory">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 12 }}>
          {SHORTCUTS.map((s) => (
            <Shortcut key={s.id} item={s} onClick={() => onNavigate?.({ id: s.id, view: s.view, label: s.label })} />
          ))}
        </div>
      </Panel>

      <Panel title="Factory details">
        <MetaRow label="Location" value={factory.address || '—'} />
        <MetaRow label="State" value={factory.state || '—'} />
        <MetaRow label="Phone" value={factory.phone || '—'} />
        <MetaRow label="VAT registration number" value={factory.vatEnabled ? (factory.vatRegistrationNumber || '—') : '—'} />
      </Panel>
    </Page>
  )
}
