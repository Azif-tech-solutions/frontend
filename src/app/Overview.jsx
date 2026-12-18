// Overview.jsx — the company home screen: quick actions and live figures for
// today (sales, money owed, goods owed, open alerts, customers), each pulled
// from the endpoint behind the page it links to.
import { useEffect, useState } from 'react'
import { Icon } from '../ds/components/core/Icon.jsx'
import { useStore } from './store.jsx'
import { fmt, moneyShort } from './utils.js'
import CashierApi from '../api/CashierApi.ts'
import InvoiceApi from '../api/InvoiceApi.ts'
import HistoryApi from '../api/HistoryApi.ts'
import CustomerApi from '../api/CustomerApi.ts'

const cashierApi = new CashierApi()
const invoiceApi = new InvoiceApi()
const historyApi = new HistoryApi()
const customerApi = new CustomerApi()

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Each figure is loaded on its own; one that fails (e.g. no permission) just shows a dash. */
function useFigures() {
  const [f, setF] = useState({})
  useEffect(() => {
    let cancelled = false
    const day = ymd(new Date())
    const monthStart = ymd(new Date(new Date().getFullYear(), new Date().getMonth(), 1))
    const put = (key) => (res) => { if (!cancelled) setF((s) => ({ ...s, [key]: res?.data ?? null })) }
    const fail = (key) => () => { if (!cancelled) setF((s) => ({ ...s, [key]: false })) }
    cashierApi.getCashierReportsSalesDaily({ from: day, to: day }).then(put('today'), fail('today'))
    cashierApi.getCashierReportsSalesDaily({ from: monthStart, to: day }).then(put('month'), fail('month'))
    invoiceApi.listReceivables({ page: 0, size: 1 }).then(put('receivables'), fail('receivables'))
    cashierApi.getPendingSupply({ page: 0, size: 1 }).then(put('supply'), fail('supply'))
    historyApi.getAuditAlerts({ status: 'OPEN', page: 0, size: 1 }).then(put('alerts'), fail('alerts'))
    customerApi.getCustomerStats().then(put('customers'), fail('customers'))
    return () => { cancelled = true }
  }, [])
  return f
}

/** undefined while loading, false when it failed. */
const show = (v, fn) => (v === undefined ? '…' : v === false || v === null ? '—' : fn(v))

function Kpi({ icon, label, value, foot }) {
  return (
    <div style={{ background: 'var(--surface-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-xs)', padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
        <span style={{ font: 'var(--type-eyebrow)', letterSpacing: 'var(--ls-widest)', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{label}</span>
        <span style={{ display: 'grid', placeItems: 'center', width: 30, height: 30, borderRadius: 'var(--radius-lg)', background: 'var(--surface-sunken)', border: '1px solid var(--border-default)' }}>
          <Icon name={icon} size={15} color="var(--text-strong)" />
        </span>
      </div>
      <div style={{ font: 'var(--fw-bold) var(--text-3xl)/1 var(--font-mono)', letterSpacing: 'var(--ls-tight)', color: 'var(--text-strong)' }}>{value}</div>
      <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', marginTop: 8 }}>{foot}</div>
    </div>
  )
}

/**
 * Quick action — the primary call to action on this screen, so it is deliberately
 * louder than a plain Card: brand-tinted icon badge, arrow affordance, and a lift
 * on hover that pulls the eye before anything else on the page.
 */
function QuickAction({ icon, title, description, onClick, urgent }) {
  const [hover, setHover] = useState(false)
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        textAlign: 'left', cursor: 'pointer', appearance: 'none', width: '100%',
        display: 'flex', alignItems: 'flex-start', gap: 14, padding: '18px 18px 20px',
        background: 'var(--surface-card)',
        border: `1px solid ${hover || urgent ? 'var(--brand)' : 'var(--brand-border)'}`,
        outline: urgent ? '2px solid var(--brand-subtle-hover)' : 'none',
        borderRadius: 'var(--radius-card)',
        boxShadow: hover ? 'var(--shadow-md)' : 'var(--shadow-xs)',
        transform: hover ? 'translateY(-2px)' : 'none',
        transition: 'box-shadow var(--dur-normal) var(--ease-standard), border-color var(--dur-fast) var(--ease-standard), transform var(--dur-fast) var(--ease-standard)',
      }}
    >
      <span style={{
        display: 'grid', placeItems: 'center', width: 40, height: 40, flex: '0 0 auto',
        borderRadius: 'var(--radius-lg)', background: hover || urgent ? 'var(--brand)' : 'var(--brand-subtle)',
        transition: 'background var(--dur-fast) var(--ease-standard)',
      }}>
        <Icon name={icon} size={19} color={hover || urgent ? 'var(--brand-on)' : 'var(--brand)'} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ font: 'var(--type-h4)', letterSpacing: 'var(--ls-tight)', color: 'var(--text-strong)' }}>{title}</span>
          <Icon name="arrow-right" size={15} color="var(--brand)" style={{ transform: hover ? 'translateX(3px)' : 'none', transition: 'transform var(--dur-fast) var(--ease-standard)' }} />
        </span>
        <span style={{ display: 'block', marginTop: 6, font: 'var(--type-body)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>{description}</span>
      </span>
    </button>
  )
}

export default function Overview({ onNavigate }) {
  const { factories, activeFactory, activeShowroom } = useStore()
  const f = useFigures()
  const go = (id, label) => onNavigate({ id, view: id, label })
  const noFactories = factories.length === 0 && !activeFactory && !activeShowroom

  return (
    <div style={{ padding: '28px 32px 48px', maxWidth: 'var(--content-max)' }}>
      <section style={{
        background: 'var(--brand-subtle)', border: '1px solid var(--brand-border)',
        borderRadius: 'var(--radius-panel)', padding: 20, marginBottom: 28,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <Icon name="zap" size={15} color="var(--brand)" />
          <span style={{ font: 'var(--fw-bold) var(--text-md)/1 var(--font-ui)', letterSpacing: 'var(--ls-tight)', color: 'var(--brand)' }}>Quick actions</span>
        </div>
        <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', marginBottom: 16 }}>
          {noFactories ? 'Start with a factory: the Factory module records everything against one.' : 'The things you will do most. Start here.'}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 14 }}>
          {noFactories && (
            <QuickAction icon="factory" title="Create your first factory" description="Required before stock can be registered or any Factory screen used." urgent onClick={() => onNavigate({ id: 'f.factories', view: 'factories', label: 'Factories' })} />
          )}
          <QuickAction icon="scan-line" title="Ring up a sale" description="Open the POS on your till and sell." onClick={() => go('m.pos', 'POS')} />
          <QuickAction icon="file-text" title="Pro-forma invoice" description="Quote a customer before the sale." onClick={() => go('c.proforma', 'Pro-Forma Invoice')} />
          <QuickAction icon="circle-check-big" title="Money owed" description="Open invoices, ageing and payments." onClick={() => go('i.status', 'Status & Payment Tracking')} />
          <QuickAction icon="package" title="Register stock" description="Add finished products or raw materials to a factory." onClick={() => go('f.register', 'Stock Register')} />
        </div>
      </section>

      <div style={{ font: 'var(--type-eyebrow)', letterSpacing: 'var(--ls-widest)', textTransform: 'uppercase', color: 'var(--text-subtle)', marginBottom: 10 }}>Where the business stands today</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 14 }}>
        <Kpi icon="shopping-cart" label="Sales today" value={show(f.today, (d) => moneyShort(d.stats?.netSales))} foot={show(f.today, (d) => `${fmt(d.stats?.transactions)} transactions · ${fmt(d.stats?.units)} units`)} />
        <Kpi icon="calendar" label="Sales this month" value={show(f.month, (d) => moneyShort(d.stats?.netSales))} foot={show(f.month, (d) => `${fmt(d.stats?.transactions)} transactions · avg ${moneyShort(d.stats?.averageTransaction)}`)} />
        <Kpi icon="file-warning" label="Owed to us" value={show(f.receivables, (d) => moneyShort(d.summary?.outstandingTotal))} foot={show(f.receivables, (d) => `${moneyShort(d.summary?.overdueTotal)} overdue on ${fmt(d.summary?.overdueCount)} invoices`)} />
        <Kpi icon="truck" label="Goods still owed" value={show(f.supply, (d) => fmt(d.summary?.unitsOutstanding))} foot={show(f.supply, (d) => `units across ${fmt(d.summary?.invoicesPending)} sales`)} />
        <Kpi icon="shield-alert" label="Open audit alerts" value={show(f.alerts, (d) => fmt(d.totalItems))} foot="waiting to be investigated or dismissed" />
        <Kpi icon="users" label="Customers" value={show(f.customers, (d) => fmt(d.total))} foot={show(f.customers, (d) => `${fmt(d.dealers)} dealers · wallets hold ${moneyShort(d.walletBalanceTotal)}`)} />
      </div>
    </div>
  )
}
