// import { useState } from 'react'
// import { Button } from '../../ds/components/core/Button.jsx'
// import { RegisterShell } from '../shells/RegisterShell.jsx'
// import { Callout } from '../shells/Page.jsx'
// import { deletedItems, suspendedProducts } from '../sampleProcess.js'
// import { fmt, money, moneyShort } from '../utils.js'

// // The PRD gives this module two jobs: recover deleted products, and suspend
// // products from sale without deleting them.
// const TABS = [
//   { value: 'deleted', label: 'Deleted items', icon: 'trash-2' },
//   { value: 'suspended', label: 'Suspended from sale', icon: 'circle-pause' },
// ]

// export default function RecycleBin({ leaf, moduleLabel, parentLabel }) {
//   const [tab, setTab] = useState('deleted')
//   const isDeleted = tab === 'deleted'

//   const deletedRows = deletedItems.map((d) => ({ ...d, value: d.qty * d.unitCost }))
//   const suspendedRows = suspendedProducts.map((s) => ({ ...s, value: s.qty * s.unitCost }))
//   const rows = isDeleted ? deletedRows : suspendedRows

//   const deletedColumns = [
//     { key: 'code', label: 'Code', width: 110, mono: true },
//     { key: 'product', label: 'Product', width: 280 },
//     { key: 'qty', label: 'Quantity held', width: 150, align: 'right', mono: true, render: (r) => fmt(r.qty) },
//     { key: 'unitCost', label: 'Unit cost', width: 150, align: 'right', mono: true, render: (r) => money(r.unitCost) },
//     { key: 'value', label: 'Value held', width: 175, align: 'right', mono: true, render: (r) => money(r.value) },
//     { key: 'reason', label: 'Reason deleted', width: 240 },
//     { key: 'deletedBy', label: 'Deleted by', width: 160 },
//     { key: 'deleted', label: 'Deleted on', width: 140 },
//     { key: 'retention', label: 'Held until', width: 140 },
//     {
//       key: 'action', label: 'Action', width: 200, sortable: false,
//       render: () => (
//         <div style={{ display: 'flex', gap: 6 }}>
//           <Button size="sm" iconLeft="undo-2">Restore</Button>
//           <Button size="sm" variant="secondary">Purge</Button>
//         </div>
//       ),
//     },
//   ]

//   const suspendedColumns = [
//     { key: 'code', label: 'Code', width: 110, mono: true },
//     { key: 'product', label: 'Product', width: 250 },
//     { key: 'qty', label: 'Stock held', width: 140, align: 'right', mono: true, render: (r) => fmt(r.qty) },
//     { key: 'unitCost', label: 'Unit cost', width: 150, align: 'right', mono: true, render: (r) => money(r.unitCost) },
//     { key: 'price', label: 'Selling price', width: 150, align: 'right', mono: true, render: (r) => money(r.price) },
//     { key: 'value', label: 'Value held', width: 175, align: 'right', mono: true, render: (r) => money(r.value) },
//     { key: 'reason', label: 'Reason suspended', width: 320 },
//     { key: 'suspended', label: 'Suspended on', width: 150 },
//     { key: 'review', label: 'Review on', width: 140 },
//     {
//       key: 'action', label: 'Action', width: 175, sortable: false,
//       render: () => (
//         <div style={{ display: 'flex', gap: 6 }}>
//           <Button size="sm" iconLeft="play">Resume</Button>
//           <Button size="sm" variant="secondary">Reprice</Button>
//         </div>
//       ),
//     },
//   ]

//   const heldValue = rows.reduce((n, r) => n + r.value, 0)

//   return (
//     <RegisterShell
//       wide
//       crumbs={[moduleLabel, parentLabel]}
//       title={leaf?.label || 'Recycle Bin'}
//       icon={leaf?.icon}
//       description="Temporary storage for deleted products along with their quantities and values, so they can be reviewed or recovered. Also used to suspend a product from sale without removing it."
//       tabs={TABS}
//       tab={tab}
//       onTabChange={setTab}
//       searchPlaceholder={isDeleted ? 'Search deleted products…' : 'Search suspended products…'}
//       stats={isDeleted
//         ? [
//             { label: 'Items deleted', value: String(deletedRows.length) },
//             { label: 'Quantity held', value: fmt(deletedRows.reduce((n, r) => n + r.qty, 0)) },
//             { label: 'Value recoverable', value: moneyShort(heldValue) },
//             { label: 'Oldest deletion', value: '08 Aug', hint: 'Purges 07 Sep' },
//           ]
//         : [
//             { label: 'Products suspended', value: String(suspendedRows.length) },
//             { label: 'Stock held back', value: fmt(suspendedRows.reduce((n, r) => n + r.qty, 0)) },
//             { label: 'Value held back', value: moneyShort(heldValue) },
//             { label: 'Next review', value: '30 Aug', hint: 'Cocoa Wafer 40g' },
//           ]}
//       columns={isDeleted ? deletedColumns : suspendedColumns}
//       rows={rows}
//       totals={{ code: 'Total', qty: fmt(rows.reduce((n, r) => n + r.qty, 0)), value: money(heldValue) }}
//       emptyTitle={isDeleted ? 'Recycle bin is empty' : 'No products suspended'}
//       emptyDescription={isDeleted
//         ? 'Deleted products appear here and can be restored until their retention date passes.'
//         : 'Suspend a product to hold it back from sale while keeping its stock and records intact.'}
//       footnote={isDeleted
//         ? 'Deleted products retain their quantity and value while held. Restoring returns the product and its stock to circulation; purging removes it permanently and cannot be undone.'
//         : 'Suspended products keep their stock and history but cannot be sold. Use this while monitoring market conditions or when exchange-rate movement makes current pricing unprofitable.'}
//     >
//       {!isDeleted && suspendedRows.length > 0 && (
//         <Callout tone="info" icon="circle-pause" title={`${moneyShort(heldValue)} of stock is held back from sale`}>
//           Suspension keeps a product off the point of sale without deleting it — useful while watching demand, or
//           when exchange-rate movement means current prices no longer cover landing cost. Resume or reprice at review.
//         </Callout>
//       )}
//     </RegisterShell>
//   )
// }


import { useCallback, useEffect, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Switch } from '../../ds/components/forms/Switch.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import { RegisterShell } from '../shells/RegisterShell.jsx'
import { Callout } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDate, money, moneyShort } from '../utils.js'
import HistoryApi from '../../api/HistoryApi.js'
import InventoryApi from '../../api/InventoryApi.js'

const historyApi = new HistoryApi()
const inventoryApi = new InventoryApi()

const PAGE_SIZE = 20

const TABS = [
  { value: 'deleted', label: 'Deleted items', icon: 'trash-2' },
  { value: 'suspended', label: 'Suspended from sale', icon: 'circle-pause' },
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

const todayStr = () => new Date().toISOString().slice(0, 10)

const inDays = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

/* ------------------------------------------------------------------ */
/*  Stock item picker (same pattern as CommsGuide)                     */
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
/*  Delete product → recycle bin                                       */
/* ------------------------------------------------------------------ */
function DeleteProductDialog({ open, onClose, onDone }) {
  const { showToast } = useStore()
  const [item, setItem] = useState(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) {
      setItem(null)
      setReason('')
    }
  }, [open])

  const canSubmit = !!item && reason.trim().length > 0 && !busy

  async function submit() {
    if (!canSubmit) return
    setBusy(true)
    try {
      await historyApi.deleteProductRecycleBin({
        stockItemId: item.id,
        reason: reason.trim(),
      })
      showToast('Moved to recycle bin', `${item.name} · held for recovery`)
      onDone?.()
      onClose()
    } catch (e) {
      showToast('Could not delete product', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {busy && <Loader overlay label="Deleting…" />}
      <Dialog
        open={open}
        title="Delete a product to the recycle bin"
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={!canSubmit}>
              Delete
            </Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ color: 'var(--text-muted)', font: 'var(--type-body)' }}>
            The product leaves circulation but its stock and value are held. It can be restored
            until the retention window closes.
          </div>
          <StockItemPicker label="Product *" value={item} onChange={setItem} />
          <Input
            label="Reason *"
            value={reason}
            onChange={(e) => setReason(val(e))}
            placeholder="Why is this product being removed?"
          />
        </div>
      </Dialog>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Suspend product from sale                                          */
/* ------------------------------------------------------------------ */
function SuspendDialog({ open, onClose, onDone }) {
  const { showToast } = useStore()
  const [item, setItem] = useState(null)
  const [reason, setReason] = useState('')
  const [reviewOn, setReviewOn] = useState(inDays(30))
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) {
      setItem(null)
      setReason('')
      setReviewOn(inDays(30))
    }
  }, [open])

  const canSubmit = !!item && reason.trim().length > 0 && !!reviewOn && !busy

  async function submit() {
    if (!canSubmit) return
    setBusy(true)
    try {
      await historyApi.suspendProductFromSale({
        stockItemId: item.id,
        reason: reason.trim(),
        reviewOn,
      })
      showToast('Product suspended', `${item.name} · review on ${fmtDate(reviewOn)}`)
      onDone?.()
      onClose()
    } catch (e) {
      showToast('Could not suspend product', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {busy && <Loader overlay label="Suspending…" />}
      <Dialog
        open={open}
        title="Suspend a product from sale"
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={!canSubmit}>
              Suspend
            </Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ color: 'var(--text-muted)', font: 'var(--type-body)' }}>
            Suspension takes the product off the point of sale while keeping its stock, prices
            and history intact. Resume, reprice or cancel at review.
          </div>
          <StockItemPicker label="Product *" value={item} onChange={setItem} />
          <Input
            label="Reason *"
            value={reason}
            onChange={(e) => setReason(val(e))}
            placeholder="e.g. awaiting new price list"
          />
          <Input
            label="Review on *"
            type="date"
            value={reviewOn}
            onChange={(e) => setReviewOn(val(e))}
            hint="The date this suspension should be revisited."
          />
        </div>
      </Dialog>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Restore a deleted product                                          */
/* ------------------------------------------------------------------ */
function RestoreDialog({ row, onClose, onDone }) {
  const { showToast } = useStore()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (row) setNote('')
  }, [row])

  async function submit() {
    if (!row) return
    setBusy(true)
    try {
      await historyApi.restoreProductRecycleBin(row.stockItem.id, note.trim())
      showToast('Product restored', `${row.stockItem.name} is back in circulation`)
      onDone?.()
      onClose()
    } catch (e) {
      showToast('Could not restore product', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {busy && <Loader overlay label="Restoring…" />}
      <Dialog
        open={!!row}
        title={row ? `Restore ${row.stockItem.name}?` : 'Restore product'}
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={submit}>Restore</Button>
          </>
        }
      >
        {row && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ color: 'var(--text-muted)', font: 'var(--type-body)' }}>
              {row.stockItem.name} ({row.stockItem.code}) will return to circulation with its
              quantity and stock value intact.
            </div>
            <Input
              label="Note"
              value={note}
              onChange={(e) => setNote(val(e))}
              placeholder="Optional — recorded against the restore"
            />
          </div>
        )}
      </Dialog>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Purge a deleted product                                            */
/* ------------------------------------------------------------------ */
function PurgeDialog({ row, onClose, onDone }) {
  const { showToast } = useStore()
  const [confirmCode, setConfirmCode] = useState('')
  const [writeOffConfirmed, setWriteOffConfirmed] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (row) {
      setConfirmCode('')
      setWriteOffConfirmed(false)
      setReason('')
    }
  }, [row])

  const expected = (row?.stockItem?.code || '').trim()
  const matches =
    expected.length > 0 && confirmCode.trim().toLowerCase() === expected.toLowerCase()
  const canSubmit = matches && writeOffConfirmed && reason.trim().length > 0 && !busy

  async function submit() {
    if (!canSubmit) return
    setBusy(true)
    try {
      await historyApi.purgeProductRecycleBin(row.stockItem.id, {
        confirmCode: confirmCode.trim(),
        writeOffConfirmed: true,
        reason: reason.trim(),
      })
      showToast('Product purged', `${row.stockItem.name} is gone permanently`)
      onDone?.()
      onClose()
    } catch (e) {
      showToast('Could not purge product', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {busy && <Loader overlay label="Purging…" />}
      <Dialog
        open={!!row}
        title={row ? `Purge ${row.stockItem.name}?` : 'Purge product'}
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Keep in bin
            </Button>
            <Button onClick={submit} disabled={!canSubmit}>
              Purge permanently
            </Button>
          </>
        }
      >
        {row && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Callout tone="warning" icon="triangle-alert" title="This cannot be undone">
              Purging removes the product and its held stock permanently. The write-off of{' '}
              <strong>{money(row.valueHeld || 0)}</strong> cannot be reversed.
            </Callout>
            <Input
              label={`Type the product code (${expected}) to confirm *`}
              value={confirmCode}
              onChange={(e) => setConfirmCode(val(e))}
              placeholder={expected}
              error={
                confirmCode.length > 0 && !matches ? 'Does not match the product code' : undefined
              }
            />
            <Input
              label="Reason *"
              value={reason}
              onChange={(e) => setReason(val(e))}
              placeholder="Why is this stock being written off?"
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Switch checked={writeOffConfirmed} onChange={setWriteOffConfirmed} />
              <div>
                <div
                  style={{
                    font: 'var(--fw-semibold) var(--text-sm)/1.3 var(--font-ui)',
                    color: 'var(--text-strong)',
                  }}
                >
                  I confirm the write-off
                </div>
                <div
                  style={{
                    font: 'var(--fw-regular) var(--text-xs)/1.4 var(--font-ui)',
                    color: 'var(--text-muted)',
                    marginTop: 2,
                  }}
                >
                  Required to proceed with a permanent purge.
                </div>
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Resume a suspended product                                         */
/* ------------------------------------------------------------------ */
function ResumeDialog({ row, onClose, onDone }) {
  const { showToast } = useStore()
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (row) setNote('')
  }, [row])

  async function submit() {
    if (!row) return
    setBusy(true)
    try {
      await historyApi.resumeProductFromSale(row.stockItem.id, note.trim())
      showToast('Product resumed', `${row.stockItem.name} is back on sale`)
      onDone?.()
      onClose()
    } catch (e) {
      showToast('Could not resume product', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {busy && <Loader overlay label="Resuming…" />}
      <Dialog
        open={!!row}
        title={row ? `Resume ${row.stockItem.name}?` : 'Resume product'}
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={submit}>Resume</Button>
          </>
        }
      >
        {row && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ color: 'var(--text-muted)', font: 'var(--type-body)' }}>
              {row.stockItem.name} ({row.stockItem.code}) becomes selectable at the point of sale
              again at its existing price.
            </div>
            <Input
              label="Note"
              value={note}
              onChange={(e) => setNote(val(e))}
              placeholder="Optional — recorded against the resume"
            />
          </div>
        )}
      </Dialog>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Reprice-and-resume                                                 */
/* ------------------------------------------------------------------ */
function RepriceAndResumeDialog({ row, onClose, onDone }) {
  const { showToast } = useStore()
  const [retailPrice, setRetailPrice] = useState('')
  const [dealerPrice, setDealerPrice] = useState('')
  const [effectiveFrom, setEffectiveFrom] = useState(todayStr())
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (row) {
      setRetailPrice('')
      setDealerPrice('')
      setEffectiveFrom(todayStr())
    }
  }, [row])

  const canSubmit =
    !!row &&
    Number(retailPrice) > 0 &&
    Number(dealerPrice) > 0 &&
    !!effectiveFrom &&
    !busy

  async function submit() {
    if (!canSubmit) return
    setBusy(true)
    try {
      await historyApi.repriceandResumeProductFromSale(row.stockItem.id, {
        retailPrice: String(Number(retailPrice)),
        dealerPrice: String(Number(dealerPrice)),
        effectiveFrom,
      })
      showToast(
        'Repriced and resumed',
        `${row.stockItem.name} · retail ${money(Number(retailPrice))} · dealer ${money(Number(dealerPrice))}`
      )
      onDone?.()
      onClose()
    } catch (e) {
      showToast('Could not reprice product', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {busy && <Loader overlay label="Repricing…" />}
      <Dialog
        open={!!row}
        title={row ? `Reprice and resume ${row.stockItem.name}` : 'Reprice and resume'}
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={!canSubmit}>
              Reprice & resume
            </Button>
          </>
        }
      >
        {row && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ color: 'var(--text-muted)', font: 'var(--type-body)' }}>
              Sets new retail and dealer prices and puts the product back on sale in the same
              step. Use this when exchange-rate movement makes old prices unprofitable.
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
              }}
            >
              <Input
                label="Retail price (₦) *"
                type="number"
                value={retailPrice}
                onChange={(e) => setRetailPrice(val(e))}
                placeholder="0.00"
              />
              <Input
                label="Dealer price (₦) *"
                type="number"
                value={dealerPrice}
                onChange={(e) => setDealerPrice(val(e))}
                placeholder="0.00"
              />
            </div>
            <Input
              label="Effective from *"
              type="date"
              value={effectiveFrom}
              onChange={(e) => setEffectiveFrom(val(e))}
            />
            <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>
              Unit cost carried: <strong>{money(row.unitCost || 0)}</strong> · stock held:{' '}
              <strong>{fmt(row.stockHeld || 0)}</strong>
            </div>
          </div>
        )}
      </Dialog>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Update review date on suspended item                               */
/* ------------------------------------------------------------------ */
function UpdateReviewDialog({ row, onClose, onDone }) {
  const { showToast } = useStore()
  const [reviewOn, setReviewOn] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (row) setReviewOn(row.reviewOn ? row.reviewOn.slice(0, 10) : inDays(30))
  }, [row])

  const canSubmit = !!row && !!reviewOn && !busy

  async function submit() {
    if (!canSubmit) return
    setBusy(true)
    try {
      await historyApi.updateSuspenededItemReviewDataInRecycleBin(row.stockItem.id, reviewOn)
      showToast('Review date updated', `${row.stockItem.name} · ${fmtDate(reviewOn)}`)
      onDone?.()
      onClose()
    } catch (e) {
      showToast('Could not update review date', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {busy && <Loader overlay label="Saving…" />}
      <Dialog
        open={!!row}
        title={row ? `Change review date — ${row.stockItem.name}` : 'Change review date'}
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={!canSubmit}>
              Save
            </Button>
          </>
        }
      >
        {row && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ color: 'var(--text-muted)', font: 'var(--type-body)' }}>
              Pushes the review out — the product stays suspended until then.
            </div>
            <Input
              label="Review on *"
              type="date"
              value={reviewOn}
              onChange={(e) => setReviewOn(val(e))}
            />
          </div>
        )}
      </Dialog>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Main page                                                          */
/* ------------------------------------------------------------------ */
export default function RecycleBin({ leaf, moduleLabel, parentLabel }) {
  const { showToast } = useStore()
  const [tab, setTab] = useState('deleted')
  const isDeleted = tab === 'deleted'

  // list state (shared across tabs — resets on tab change)
  const [rows, setRows] = useState([])
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  // dialogs
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [suspendOpen, setSuspendOpen] = useState(false)
  const [restoreRow, setRestoreRow] = useState(null)
  const [purgeRow, setPurgeRow] = useState(null)
  const [resumeRow, setResumeRow] = useState(null)
  const [repriceRow, setRepriceRow] = useState(null)
  const [reviewRow, setReviewRow] = useState(null)

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim())
      setPage(0)
    }, 350)
    return () => clearTimeout(t)
  }, [search])

  // reset on tab change
  useEffect(() => {
    setSearch('')
    setDebounced('')
    setPage(0)
  }, [tab])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (isDeleted) {
        const res = await historyApi.listDeletedProducts({
          page,
          size: PAGE_SIZE,
          q: debounced,
        })
        const paged = res.data
        setRows(paged.items || [])
        setTotalPages(paged.totalPages || 0)
        setTotalItems(paged.totalItems || 0)
      } else {
        const res = await historyApi.listSuspendedItemsInRecycleBin({
          page,
          size: PAGE_SIZE,
          q: debounced,
        })
        const paged = res.data
        setRows(paged.items || [])
        setTotalPages(paged.totalPages || 0)
        setTotalItems(paged.totalItems || 0)
      }
    } catch (e) {
      showToast(
        isDeleted ? 'Could not load deleted products' : 'Could not load suspended products',
        e.message,
        true
      )
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDeleted, page, debounced, showToast, refreshKey])

  useEffect(() => {
    load()
  }, [load])

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), [])

  /* Columns ---------------------------------------------------------- */
  const deletedColumns = [
    {
      key: 'code',
      label: 'Code',
      width: 110,
      mono: true,
      render: (r) => r.stockItem?.code || '—',
    },
    {
      key: 'product',
      label: 'Product',
      width: 280,
      render: (r) => r.stockItem?.name || '—',
    },
    {
      key: 'quantityHeld',
      label: 'Quantity held',
      width: 150,
      align: 'right',
      mono: true,
      render: (r) => fmt(r.quantityHeld || 0),
    },
    {
      key: 'unitCost',
      label: 'Unit cost',
      width: 150,
      align: 'right',
      mono: true,
      render: (r) => money(r.unitCost || 0),
    },
    {
      key: 'valueHeld',
      label: 'Value held',
      width: 175,
      align: 'right',
      mono: true,
      render: (r) => money(r.valueHeld || 0),
    },
    { key: 'reason', label: 'Reason deleted', width: 240, render: (r) => r.reason || '—' },
    {
      key: 'deletedBy',
      label: 'Deleted by',
      width: 170,
      render: (r) => r.deletedBy?.name || '—',
    },
    {
      key: 'deletedOn',
      label: 'Deleted on',
      width: 140,
      render: (r) => (r.deletedOn ? fmtDate(r.deletedOn) : '—'),
    },
    {
      key: 'heldUntil',
      label: 'Held until',
      width: 140,
      render: (r) => (r.heldUntil ? fmtDate(r.heldUntil) : '—'),
    },
    {
      key: 'purgeEligible',
      label: 'Purge',
      width: 110,
      render: (r) => (
        <Badge tone={r.purgeEligible ? 'success' : 'neutral'}>
          {r.purgeEligible ? 'Eligible' : 'Locked'}
        </Badge>
      ),
    },
    {
      key: 'action',
      label: 'Action',
      width: 210,
      sortable: false,
      render: (r) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button
            size="sm"
            iconLeft="undo-2"
            onClick={(e) => {
              e.stopPropagation()
              setRestoreRow(r)
            }}
          >
            Restore
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={(e) => {
              e.stopPropagation()
              setPurgeRow(r)
            }}
            disabled={!r.purgeEligible}
          >
            Purge
          </Button>
        </div>
      ),
    },
  ]

  const suspendedColumns = [
    {
      key: 'code',
      label: 'Code',
      width: 110,
      mono: true,
      render: (r) => r.stockItem?.code || '—',
    },
    {
      key: 'product',
      label: 'Product',
      width: 250,
      render: (r) => r.stockItem?.name || '—',
    },
    {
      key: 'stockHeld',
      label: 'Stock held',
      width: 140,
      align: 'right',
      mono: true,
      render: (r) => fmt(r.stockHeld || 0),
    },
    {
      key: 'unitCost',
      label: 'Unit cost',
      width: 150,
      align: 'right',
      mono: true,
      render: (r) => money(r.unitCost || 0),
    },
    {
      key: 'valueHeld',
      label: 'Value held',
      width: 175,
      align: 'right',
      mono: true,
      render: (r) => money(r.valueHeld || 0),
    },
    { key: 'reason', label: 'Reason suspended', width: 280, render: (r) => r.reason || '—' },
    {
      key: 'suspendedOn',
      label: 'Suspended on',
      width: 150,
      render: (r) => (r.suspendedOn ? fmtDate(r.suspendedOn) : '—'),
    },
    {
      key: 'reviewOn',
      label: 'Review on',
      width: 140,
      render: (r) => (r.reviewOn ? fmtDate(r.reviewOn) : '—'),
    },
    {
      key: 'action',
      label: 'Action',
      width: 280,
      sortable: false,
      render: (r) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button
            size="sm"
            iconLeft="play"
            onClick={(e) => {
              e.stopPropagation()
              setResumeRow(r)
            }}
          >
            Resume
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={(e) => {
              e.stopPropagation()
              setRepriceRow(r)
            }}
          >
            Reprice
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation()
              setReviewRow(r)
            }}
          >
            Review
          </Button>
        </div>
      ),
    },
  ]

  const columns = isDeleted ? deletedColumns : suspendedColumns

  /* Stats / totals --------------------------------------------------- */
  const heldValue = rows.reduce((n, r) => n + (r.valueHeld || 0), 0)
  const heldQty = rows.reduce(
    (n, r) => n + (isDeleted ? r.quantityHeld || 0 : r.stockHeld || 0),
    0
  )
  const purgeEligibleCount = isDeleted ? rows.filter((r) => r.purgeEligible).length : 0
  const dueForReview = isDeleted
    ? 0
    : rows.filter((r) => {
        if (!r.reviewOn) return false
        return new Date(r.reviewOn) <= new Date()
      }).length

  return (
    <>
      {loading && <Loader overlay label="Loading…" />}
      <RegisterShell
        wide
        crumbs={[moduleLabel, parentLabel]}
        title={leaf?.label || 'Recycle Bin'}
        icon={leaf?.icon}
        description="Temporary storage for deleted products along with their quantities and values, so they can be reviewed or recovered. Also used to suspend a product from sale without removing it."
        tabs={TABS}
        tab={tab}
        onTabChange={setTab}
        createLabel={isDeleted ? 'Delete product' : 'Suspend product'}
        onCreate={() => (isDeleted ? setDeleteOpen(true) : setSuspendOpen(true))}
        search={search}
        onSearch={setSearch}
        searchPlaceholder={
          isDeleted ? 'Search deleted products…' : 'Search suspended products…'
        }
        pagination={{
          page,
          pageCount: totalPages,
          pageSize: PAGE_SIZE,
          total: totalItems,
          onPage: setPage,
        }}
        stats={
          isDeleted
            ? [
                { label: 'Items in bin', value: String(totalItems) },
                { label: 'Quantity held (page)', value: fmt(heldQty) },
                { label: 'Value recoverable (page)', value: moneyShort(heldValue) },
                {
                  label: 'Purge eligible (page)',
                  value: String(purgeEligibleCount),
                  tone: purgeEligibleCount ? 'warning' : undefined,
                },
              ]
            : [
                { label: 'Products suspended', value: String(totalItems) },
                { label: 'Stock held back (page)', value: fmt(heldQty) },
                { label: 'Value held back (page)', value: moneyShort(heldValue) },
                {
                  label: 'Due for review (page)',
                  value: String(dueForReview),
                  tone: dueForReview ? 'warning' : undefined,
                },
              ]
        }
        columns={columns}
        rows={rows}
        totals={
          isDeleted
            ? {
                code: 'Total',
                quantityHeld: fmt(heldQty),
                valueHeld: money(heldValue),
              }
            : {
                code: 'Total',
                stockHeld: fmt(heldQty),
                valueHeld: money(heldValue),
              }
        }
        onRowClick={() => {}}
        emptyTitle={isDeleted ? 'Recycle bin is empty' : 'No products suspended'}
        emptyDescription={
          isDeleted
            ? 'Deleted products appear here and can be restored until their retention date passes.'
            : 'Suspend a product to hold it back from sale while keeping its stock and records intact.'
        }
        footnote={
          isDeleted
            ? 'Deleted products retain their quantity and value while held. Restoring returns the product and its stock to circulation; purging removes it permanently and cannot be undone.'
            : 'Suspended products keep their stock and history but cannot be sold. Use this while monitoring market conditions or when exchange-rate movement makes current pricing unprofitable.'
        }
      >
        {!isDeleted && rows.length > 0 && (
          <Callout
            tone="info"
            icon="circle-pause"
            title={`${moneyShort(heldValue)} of stock is held back from sale`}
          >
            Suspension keeps a product off the point of sale without deleting it — useful while
            watching demand, or when exchange-rate movement means current prices no longer
            cover landing cost. Resume or reprice at review.
          </Callout>
        )}

        <DeleteProductDialog
          open={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onDone={refresh}
        />
        <SuspendDialog
          open={suspendOpen}
          onClose={() => setSuspendOpen(false)}
          onDone={refresh}
        />
        <RestoreDialog
          row={restoreRow}
          onClose={() => setRestoreRow(null)}
          onDone={refresh}
        />
        <PurgeDialog
          row={purgeRow}
          onClose={() => setPurgeRow(null)}
          onDone={refresh}
        />
        <ResumeDialog
          row={resumeRow}
          onClose={() => setResumeRow(null)}
          onDone={refresh}
        />
        <RepriceAndResumeDialog
          row={repriceRow}
          onClose={() => setRepriceRow(null)}
          onDone={refresh}
        />
        <UpdateReviewDialog
          row={reviewRow}
          onClose={() => setReviewRow(null)}
          onDone={refresh}
        />
      </RegisterShell>
    </>
  )
}