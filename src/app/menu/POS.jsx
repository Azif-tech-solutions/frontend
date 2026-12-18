// POS.jsx — Menu › POS (PRD 5.8.2)
// A till-first version of Cashier › Sales: it opens straight on "start a sale"
// (checking the cashier's till), lists the cashier's own open sales to resume,
// and after a sale is completed goes straight on to the next one. The sale flow
// itself (cart, payment, completion, void/invoice actions) is the same
// component Cashier › Sales uses, so both screens behave identically.
import { useCallback, useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import { ReportTable } from '../../ds/components/data/ReportTable.jsx'
import { Panel, MetaRow } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDateTime, money } from '../utils.js'
import { NewSaleForm, SaleCheckout, SaleDetail, SaleActionDialog } from '../cashier/Sales.jsx'
import CashierApi from '../../api/CashierApi.ts'

const cashierApi = new CashierApi()

// Same rule as Cashier › Sales: anything not closed can still be edited at checkout.
const CLOSED = ['COMPLETED', 'VOIDED', 'VOID', 'ABANDONED', 'CANCELLED']
const isOpenStatus = (s) => !CLOSED.includes(String(s || '').toUpperCase())
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** The cashier's open sales (to resume) and what they have sold today. */
function MyTill({ userId, onResume, refreshKey }) {
  const [open, setOpen] = useState(null)
  const [today, setToday] = useState(null)

  useEffect(() => {
    let cancelled = false
    const mine = userId ? { cashierUserId: userId } : {}
    const day = ymd(new Date())
    Promise.all([
      cashierApi.listSales({ ...mine, status: 'OPEN', page: 0, size: 20 }).catch(() => null),
      cashierApi.listSales({ ...mine, status: 'COMPLETED', from: day, to: day, page: 0, size: 200 }).catch(() => null),
    ]).then(([o, t]) => {
      if (cancelled) return
      setOpen(o?.data?.items || [])
      setToday(t?.data || { items: [], totalItems: 0 })
    })
    return () => { cancelled = true }
  }, [userId, refreshKey])

  const todayItems = today?.items || []
  const todayTotal = todayItems.reduce((n, r) => n + (Number(r.total) || 0), 0)

  return (
    <>
      <Panel title="Today on your till">
        {!today ? (
          <Loader label="Loading…" />
        ) : (
          <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>
            <MetaRow label="Sales completed" value={fmt(today.totalItems ?? todayItems.length)} />
            <MetaRow label="Value" value={money(todayTotal)} mono />
            <MetaRow label="Open sales" value={fmt(open?.length || 0)} />
          </div>
        )}
      </Panel>
      {open && open.length > 0 && (
        <Panel title="Your open sales" description="Started but not completed. Click one to carry on." padding={0}>
          <ReportTable
            columns={[
              { key: 'ref', label: 'Reference', width: 120, mono: true },
              { key: 'customer', label: 'Customer', width: 220, render: (r) => r.customerName || r.customer?.name || 'No customer' },
              { key: 'items', label: 'Items', width: 80, align: 'right', mono: true, render: (r) => fmt(r.items || 0) },
              { key: 'total', label: 'Total so far', width: 140, align: 'right', mono: true, render: (r) => money(r.total || 0) },
              { key: 'started', label: 'Started', width: 170, render: (r) => fmtDateTime(r.createdAt || r.date) },
              { key: 'status', label: 'Status', width: 110, render: () => <Badge tone="warning">Open</Badge> },
            ]}
            rows={open}
            rowKey={(r) => r.id}
            onRowClick={onResume}
            stickyHeader={false}
            style={{ border: 'none', borderRadius: 0 }}
          />
        </Panel>
      )}
    </>
  )
}

export default function POS({ leaf, moduleLabel, parentLabel, onNavigate }) {
  const { showToast, user } = useStore()
  const crumbs = [moduleLabel, parentLabel, leaf?.label].filter(Boolean)

  const [mode, setMode] = useState('start') // start | checkout | detail
  const [sale, setSale] = useState(null)
  const [action, setAction] = useState(null)
  const [loading, setLoading] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const loadSale = useCallback(async (id) => {
    setLoading(true)
    try {
      const res = await cashierApi.getSale(id)
      setSale(res.data)
      return res.data
    } catch (e) {
      showToast('Could not load sale', e.message, true)
      return null
    } finally {
      setLoading(false)
    }
  }, [showToast])

  async function resume(row) {
    const s = await loadSale(row.id)
    if (s) setMode(isOpenStatus(s.status) ? 'checkout' : 'detail')
  }

  function nextSale() {
    setSale(null)
    setAction(null)
    setMode('start')
    setRefreshKey((k) => k + 1)
  }

  if (action && sale) {
    return (
      <SaleActionDialog
        action={action}
        sale={sale}
        crumbs={crumbs}
        onBack={() => setAction(null)}
        onDone={async (kind) => {
          setAction(null)
          if (kind === 'abandon') return nextSale()
          await loadSale(sale.id)
        }}
      />
    )
  }

  if (mode === 'checkout' && sale) {
    return (
      <SaleCheckout
        sale={sale}
        crumbs={crumbs}
        backLabel="Back to till"
        onBack={nextSale}
        onSaleChange={setSale}
        onCompleted={(s) => {
          setSale(s)
          setMode('detail')
        }}
        onAbandon={() => setAction('abandon')}
      />
    )
  }

  if (mode === 'detail' && sale) {
    return (
      <SaleDetail
        sale={sale}
        loading={loading}
        crumbs={crumbs}
        backLabel="Next sale"
        onBack={nextSale}
        onRefresh={() => loadSale(sale.id)}
        onAction={(a) => { if (['void', 'invoice', 'issueDraft', 'abandon'].includes(a)) setAction(a) }}
        onNavigate={onNavigate}
      />
    )
  }

  return (
    <>
      {loading && <Loader overlay label="Loading sale…" />}
      <NewSaleForm
        key={refreshKey}
        crumbs={crumbs}
        title={leaf?.label || 'Point of Sale'}
        description="Ring up a sale on your till. Pick the customer if there is one, add products, take payment and complete. Completed sales appear under Cashier › Sales."
        onCreated={(s) => {
          setSale(s)
          setMode('checkout')
        }}
      >
        <MyTill userId={user?.userId} onResume={resume} refreshKey={refreshKey} />
      </NewSaleForm>
    </>
  )
}
