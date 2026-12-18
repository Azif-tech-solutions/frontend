import { useCallback, useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Icon } from '../../ds/components/core/Icon.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { ReportTable } from '../../ds/components/data/ReportTable.jsx'
import { FormShell } from '../shells/FormShell.jsx'
import { Panel, FieldSet, MetaRow, Callout } from '../shells/Page.jsx'
import { money } from '../utils.js'
import { useStore } from '../store.jsx'
import CashierApi from '../../api/CashierApi.jsx'

const cashierApi = new CashierApi()

// Must live outside the component (or be wrapped in useCallback):
// SearchableSelect has `fetcher` in a useEffect dependency array, so a new
// function on every render would refetch in a loop.
const searchSales = async ({ q }) => {
  const res = await cashierApi.listSales({
    ref: q || undefined,
    page: 0,
    size: 20,
  })
  return res?.data?.items || []
}

const saleLabel = (s) => `${s.ref} · ${s.customerName || s.customer?.name || 'Walk-in'}`
const saleValue = (s) => s.id

const MODES = [
  { value: 'PERCENTAGE', label: 'Percentage', icon: 'percent' },
  { value: 'AMOUNT', label: 'Fixed amount', icon: 'banknote' },
]

const REASONS = [
  'Contract volume pricing',
  'Bulk order concession',
  'Long-standing dealer',
  'Goodwill / service recovery',
  'Clearance of slow-moving stock',
].map((r) => ({ value: r, label: r }))

// Adjust to match the backend's actual status strings
const STATUS = {
  PENDING: 'PENDING',
  APPLIED: 'APPLIED',
  REJECTED: 'REJECTED',
  WITHDRAWN: 'WITHDRAWN',
}

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: STATUS.PENDING, label: 'Pending' },
  { value: STATUS.APPLIED, label: 'Applied' },
  { value: STATUS.REJECTED, label: 'Rejected' },
  { value: STATUS.WITHDRAWN, label: 'Withdrawn' },
]

const statusTone = (s) =>
  s === STATUS.APPLIED ? 'success' : s === STATUS.REJECTED ? 'danger' : s === STATUS.WITHDRAWN ? 'neutral' : 'warning'

const CEILING_PCT = 10

const val = (e) => (e?.target ? e.target.value : e?.value ?? e)

function RowBtn({ children, onClick, tone, disabled }) {
  const color = tone === 'danger' ? 'var(--danger)' : tone === 'success' ? 'var(--success)' : 'var(--text-strong)'
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => { e.stopPropagation(); onClick() }}
      style={{
        padding: '4px 10px', font: 'var(--type-caption)', color, cursor: disabled ? 'not-allowed' : 'pointer',
        background: 'transparent', border: `1px solid ${color}`, borderRadius: 'var(--radius-sm, 6px)',
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {children}
    </button>
  )
}

export default function InstantDiscount({ leaf, moduleLabel, parentLabel }) {
  const { showToast, user } = useStore()
  const cashierUserId = user?.userId

  const [openSales, setOpenSales] = useState([])
  const [loadingSales, setLoadingSales] = useState(false)
  const [refSearch, setRefSearch] = useState('')
  const [debouncedRef, setDebouncedRef] = useState('')

  const [selectedSale, setSelectedSale] = useState(null)
  const [mode, setMode] = useState('PERCENTAGE')
  const [value, setValue] = useState('')
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const [history, setHistory] = useState([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [saleFilter, setSaleFilter] = useState(null) // selected sale object or null

  // approval flow
  const [actingId, setActingId] = useState(null) // id of the discount being approved/withdrawn/rejected
  const [rejecting, setRejecting] = useState(null) // discount currently being rejected
  const [rejectReason, setRejectReason] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setDebouncedRef(refSearch.trim()), 350)
    return () => clearTimeout(t)
  }, [refSearch])

  const loadOpenSales = useCallback(async () => {
    if (!cashierUserId) return
    setLoadingSales(true)
    try {
      const res = await cashierApi.listSales({
        status: 'OPEN',
        cashierUserId,
        ref: debouncedRef || undefined,
        page: 0,
        size: 50,
      })
      setOpenSales(res?.data?.items || [])
    } catch (e) {
      showToast('Could not load open sales', e.message, true)
    } finally {
      setLoadingSales(false)
    }
  }, [cashierUserId, debouncedRef, showToast])

  useEffect(() => { loadOpenSales() }, [loadOpenSales])

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true)
    try {
      const res = await cashierApi.listSaleDiscounts({
        saleId: saleFilter?.id || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        page: 0,
        size: 30,
      })
      setHistory(res?.data?.items || [])
    } catch (e) {
      showToast('Could not load discount history', e.message, true)
    } finally {
      setLoadingHistory(false)
    }
  }, [saleFilter, statusFilter, showToast])

  useEffect(() => { loadHistory() }, [loadHistory])

  const isPct = mode === 'PERCENTAGE'
  const entered = Number(value) || 0
  const base = selectedSale?.total || 0
  const discount = isPct ? (base * entered) / 100 : entered
  const pctOfTotal = base ? (discount / base) * 100 : 0
  const payable = base - discount

  const exceedsTotal = discount > base && base > 0
  const aboveCeiling = !exceedsTotal && pctOfTotal > CEILING_PCT

  async function applyDiscount() {
    if (!selectedSale) return showToast('Select a sale', 'Choose an open transaction first.', true)
    if (!entered || entered <= 0) return showToast('Enter a discount', 'Discount value is required.', true)
    if (isPct && entered > 100) return showToast('Invalid percentage', 'Percentage cannot exceed 100.', true)
    if (!reason) return showToast('Select a reason', 'A reason is required.', true)
    if (exceedsTotal) return showToast('Too large', 'Discount cannot exceed the transaction total.', true)

    setBusy(true)
    try {
      await cashierApi.createSaleDiscount(selectedSale.id, {
        mode,
        value: entered,
        reason,
        note: note || '',
        version: Math.floor(Math.random() * 1_000_000_000),
      })
      showToast(
        aboveCeiling ? 'Sent for approval' : 'Discount applied',
        aboveCeiling
          ? 'Discount is above the ceiling and has been routed for authorisation.'
          : 'The revised total has been pushed to the till.'
      )
      setValue('')
      setReason('')
      setNote('')
      setSelectedSale(null)
      loadOpenSales()
      loadHistory()
    } catch (e) {
      showToast('Could not apply discount', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  // ---------- approval / rejection / withdraw ----------
  async function runAction(d, fn, okTitle, okMsg, failTitle) {
    setActingId(d.id)
    try {
      await fn()
      showToast(okTitle, okMsg)
      await Promise.all([loadHistory(), loadOpenSales()])
    } catch (e) {
      showToast(failTitle, e.message, true)
    } finally {
      setActingId(null)
    }
  }

  const approve = (d) =>
    runAction(d, () => cashierApi.approveSaleDiscount(d.id), 'Discount approved',
      `${d.ref} has been applied to the sale.`, 'Could not approve')

  const withdraw = (d) => {
    if (!window.confirm(`Withdraw discount ${d.ref}? The sale total will revert.`)) return
    return runAction(d, () => cashierApi.withdrawSaleDiscount(d.id), 'Discount withdrawn',
      `${d.ref} has been withdrawn.`, 'Could not withdraw')
  }

  async function confirmReject() {
    if (!rejecting) return
    if (!rejectReason.trim()) return showToast('Reason required', 'Say why this discount is being rejected.', true)
    const d = rejecting
    await runAction(d, () => cashierApi.rejectSaleDiscount(d.id, { reason: rejectReason.trim() }),
      'Discount rejected', `${d.ref} has been rejected.`, 'Could not reject')
    setRejecting(null)
    setRejectReason('')
  }

  const isMine = (d) => d.appliedBy?.id && d.appliedBy.id === cashierUserId
  const pendingCount = history.filter((d) => d.status === STATUS.PENDING).length

  const historyColumns = [
    { key: 'ref', label: 'Reference', width: 120, mono: true },
    { key: 'sale', label: 'Sale', width: 120, mono: true, render: (d) => d.sale?.code || '—' },
    { key: 'mode', label: 'Mode', width: 110, render: (d) => (d.mode === 'PERCENTAGE' ? 'Percentage' : 'Amount') },
    { key: 'baseAmount', label: 'Original', width: 140, align: 'right', mono: true, render: (d) => money(d.baseAmount || 0) },
    { key: 'discountAmount', label: 'Discount', width: 140, align: 'right', mono: true, render: (d) => <span style={{ color: 'var(--danger)' }}>− {money(d.discountAmount || 0)}</span> },
    // NOTE: if the API already returns pctOfBase as a percent (e.g. 7.5), remove the * 100
    { key: 'pctOfBase', label: '%', width: 80, align: 'right', mono: true, render: (d) => `${((d.pctOfBase || 0) * 100).toFixed(1)}%` },
    { key: 'reason', label: 'Reason', width: 220, render: (d) => (
      <div>
        <div>{d.reason}</div>
        {d.status === STATUS.REJECTED && d.rejectionReason && (
          <div style={{ font: 'var(--type-caption)', color: 'var(--danger)', marginTop: 2 }}>Rejected: {d.rejectionReason}</div>
        )}
      </div>
    ) },
    { key: 'status', label: 'Status', width: 120, render: (d) => <Badge tone={statusTone(d.status)}>{d.status}</Badge> },
    { key: 'appliedBy', label: 'Applied by', width: 150, render: (d) => d.appliedBy?.name || '—' },
    { key: 'approvedBy', label: 'Approved by', width: 150, render: (d) => d.approvedBy?.name || '—' },
    {
      key: 'actions', label: 'Actions', width: 230, render: (d) => {
        const busyRow = actingId === d.id
        const mine = isMine(d)
        if (d.status === STATUS.PENDING) {
          return (
            <div style={{ display: 'flex', gap: 6 }}>
              {mine ? (
                <span style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>Awaiting second approver</span>
              ) : (
                <>
                  <RowBtn tone="success" disabled={busyRow} onClick={() => approve(d)}>Approve</RowBtn>
                  <RowBtn tone="danger" disabled={busyRow} onClick={() => { setRejecting(d); setRejectReason('') }}>Reject</RowBtn>
                </>
              )}
            </div>
          )
        }
        if (d.status === STATUS.APPLIED && mine) {
          return <RowBtn tone="danger" disabled={busyRow} onClick={() => withdraw(d)}>Withdraw</RowBtn>
        }
        return <span style={{ color: 'var(--text-subtle)' }}>—</span>
      },
    },
  ]

  return (
    <FormShell
      wide
      crumbs={[moduleLabel, parentLabel]}
      title={leaf?.label || 'Instant Discount'}
      icon={leaf?.icon}
      description="Apply a discount in real time to an open sale the cashier is currently processing."
      submitLabel={busy ? 'Applying…' : 'Apply discount'}
      loading={busy}
      onSubmit={applyDiscount}
      onCancel={() => {}}
      note="The discount is pushed to the cashier's till immediately (or routed for approval if above the ceiling)."
      aside={
        <>
          <Panel title="Discount effect">
            <MetaRow label="Transaction" value={selectedSale?.ref || '—'} mono />
            <MetaRow label="Cashier" value={selectedSale?.cashier?.name || '—'} />
            <MetaRow label="Original total" value={money(base)} mono />
            <MetaRow label="Discount" value={discount ? `− ${money(discount)}` : '—'} mono tone={discount ? 'negative' : undefined} />
            <MetaRow label="Share of total" value={entered ? `${pctOfTotal.toFixed(1)}%` : '—'} mono />
            <div style={{
              marginTop: 14, padding: '14px 16px',
              background: exceedsTotal ? 'var(--danger-bg)' : 'var(--brand-subtle)',
              border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)',
            }}>
              <div style={{ font: 'var(--type-eyebrow)', letterSpacing: 'var(--ls-widest)', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Amount payable</div>
              <div style={{
                marginTop: 8, font: 'var(--fw-bold) var(--text-2xl)/1 var(--font-mono)', fontVariantNumeric: 'tabular-nums',
                color: exceedsTotal ? 'var(--danger)' : 'var(--text-strong)',
              }}>
                {money(Math.max(0, payable))}
              </div>
            </div>
            {exceedsTotal && (
              <Callout tone="danger" icon="circle-alert" title="Discount exceeds the transaction" style={{ marginTop: 14 }}>
                A discount cannot be larger than the transaction total of {money(base)}.
              </Callout>
            )}
            {aboveCeiling && (
              <Callout tone="warning" icon="shield-alert" title={`Above the ${CEILING_PCT}% ceiling`} style={{ marginTop: 14 }}>
                Discounts over {CEILING_PCT}% require a second authorisation from Management. This will be routed for approval rather than applied instantly.
              </Callout>
            )}
          </Panel>

          <Callout tone="info" icon="shield-check" title="Administrator only">
            Every discount is logged against the cashier, customer and approving officer.
          </Callout>
        </>
      }
    >
      <Panel title="Open sales" description="Only open sales for the currently logged-in cashier. Search by transaction or invoice reference.">
        <div style={{ marginBottom: 12 }}>
          <Input
            placeholder="Search by TXN / invoice ref…"
            value={refSearch}
            onChange={(e) => setRefSearch(e.target.value)}
            iconLeft="search"
          />
        </div>
        {loadingSales ? (
          <div style={{ color: 'var(--text-muted)', padding: 12 }}>Loading open sales…</div>
        ) : openSales.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', padding: 12 }}>No open sales found.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 10 }}>
            {openSales.map((t) => {
              const on = selectedSale?.id === t.id
              return (
                <div
                  key={t.id}
                  onClick={() => { setSelectedSale(t); setValue('') }}
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', cursor: 'pointer',
                    background: on ? 'var(--brand-subtle)' : 'var(--surface-card)',
                    border: `1px solid ${on ? 'var(--brand-border)' : 'var(--border-default)'}`,
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <Icon name="scan-line" size={16} color={on ? 'var(--brand)' : 'var(--text-subtle)'} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ font: 'var(--fw-bold) var(--text-sm)/1.3 var(--font-mono)', color: 'var(--text-strong)' }}>{money(t.total)}</span>
                      <Badge tone="success">Open</Badge>
                    </div>
                    <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', marginTop: 3 }}>{t.customerName || t.customer?.name}</div>
                    <div style={{ font: 'var(--type-caption)', color: 'var(--text-subtle)', marginTop: 2 }}>
                      {t.ref} · {t.cashier?.name} · {t.items} items
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Panel>

      <Panel
        title="Discount"
        description="Enter the concession to apply."
        actions={<Segmented options={MODES} value={mode} onChange={setMode} size="sm" />}
      >
        <FieldSet columns={3}>
          <Input label="Customer" value={selectedSale?.customerName || selectedSale?.customer?.name || '—'} disabled />
          <Input label="Customer type" value={selectedSale?.customerType || '—'} disabled />
          <Input label="Transaction total (₦)" value={money(base)} disabled />
          <Input
            label={isPct ? 'Discount (%)' : 'Discount amount (₦)'}
            type="number"
            placeholder={isPct ? '5.0' : '0.00'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            error={exceedsTotal ? 'Cannot exceed the transaction total' : undefined}
            hint={!exceedsTotal && entered ? `${money(discount)} off · ${pctOfTotal.toFixed(1)}% of total` : undefined}
          />
          <Select
            label="Reason"
            options={REASONS}
            value={reason}
            onChange={(e) => setReason(val(e))}
            placeholder="Select reason…"
          />
          <Input
            label="Note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional note"
          />
        </FieldSet>
      </Panel>

      {rejecting && (
        <Panel
          title={`Reject ${rejecting.ref}`}
          description={`Discount of ${money(rejecting.discountAmount || 0)} on sale ${rejecting.sale?.code || ''}, applied by ${rejecting.appliedBy?.name || 'unknown'}.`}
        >
          <Input
            label="Rejection reason"
            placeholder="Why is this discount being rejected?"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <RowBtn tone="danger" disabled={actingId === rejecting.id} onClick={confirmReject}>
              {actingId === rejecting.id ? 'Rejecting…' : 'Confirm rejection'}
            </RowBtn>
            <RowBtn onClick={() => { setRejecting(null); setRejectReason('') }}>Cancel</RowBtn>
          </div>
        </Panel>
      )}

      <Panel
        title="Recent discounts"
        description={
          pendingCount
            ? `${pendingCount} pending approval. Concessions applied through this module.`
            : 'Concessions applied through this module.'
        }
        actions={
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
            <SearchableSelect
              label="Sale"
              value={saleFilter}
              onChange={setSaleFilter}
              fetcher={searchSales}
              getOptionLabel={saleLabel}
              getOptionValue={saleValue}
              placeholder="All sales"
              width={260}
            />
            <Segmented options={STATUS_FILTERS} value={statusFilter} onChange={setStatusFilter} size="sm" />
          </div>
        }
        padding={0}
      >
        {loadingHistory ? (
          <div style={{ padding: 16, color: 'var(--text-muted)' }}>Loading history…</div>
        ) : history.length === 0 ? (
          <div style={{ padding: 16, color: 'var(--text-muted)' }}>
            {saleFilter ? `No discounts on ${saleFilter.ref}.` : 'No discounts found.'}
          </div>
        ) : (
          <ReportTable
            columns={historyColumns}
            rows={history}
            rowKey={(d) => d.id}
            stickyHeader={false}
            style={{ border: 'none', borderRadius: 0 }}
          />
        )}
      </Panel>
    </FormShell>
  )
}