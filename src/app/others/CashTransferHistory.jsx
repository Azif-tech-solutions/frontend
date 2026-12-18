// import { useCallback, useEffect, useMemo, useState } from 'react'
// import { Badge } from '../../ds/components/core/Badge.jsx'
// import { Button } from '../../ds/components/core/Button.jsx'
// import { Input } from '../../ds/components/forms/Input.jsx'
// import { Select } from '../../ds/components/forms/Select.jsx'
// import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
// import Loader from '../../ds/components/core/Loader.jsx'
// import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
// import { RegisterShell } from '../shells/RegisterShell.jsx'
// import { FormShell } from '../shells/FormShell.jsx'
// import { Panel, MetaRow, FieldSet } from '../shells/Page.jsx'
// import { useStore } from '../store.jsx'
// import { fmtDate, money, moneyShort } from '../utils.js'
// import AccountApi from '../../api/AccountApi.js'
// import ShowroomApi from '../../api/ShowroomApi.js'

// const accountApi = new AccountApi()
// const showroomApi = new ShowroomApi()

// const PAGE_SIZE = 20

// const pretty = (s) =>
//   String(s || '').toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

// const val = (e) => (e?.target ? e.target.value : e?.value ?? e)

// export default function CashTransferHistory({ leaf, moduleLabel, parentLabel }) {
//   const { showToast } = useStore()

//   const [tab, setTab] = useState('list') // 'list' | 'create'
//   const [page, setPage] = useState(0)
//   const [search, setSearch] = useState('')
//   const [debouncedSearch, setDebouncedSearch] = useState('')
//   const [filters, setFilters] = useState({})
//   const [data, setData] = useState(null)
//   const [loading, setLoading] = useState(false)
//   const [showrooms, setShowrooms] = useState([])
//   const [busy, setBusy] = useState(false)

//   // detail / actions
//   const [open, setOpen] = useState(null)
//   const [confirmId, setConfirmId] = useState(null)
//   const [rejectId, setRejectId] = useState(null)
//   const [rejectReason, setRejectReason] = useState('')

//   // create form
//   const [form, setForm] = useState({
//     locationId: null,
//     cashAccountId: null,
//     depositDate: new Date().toISOString().slice(0, 10),
//     takings: '',
//     banked: '',
//     bankAccountId: null,
//     tellerReference: '',
//   })

//   useEffect(() => {
//     showroomApi
//       .listShowrooms({ status: ['ACTIVE'] })
//       .then((r) => setShowrooms(r?.data?.items || []))
//       .catch(() => {})
//   }, [])

//   useEffect(() => {
//     const t = setTimeout(() => {
//       setDebouncedSearch(search.trim())
//       setPage(0)
//     }, 350)
//     return () => clearTimeout(t)
//   }, [search])

//   const setFilter = (key, value) => {
//     setFilters((f) => ({ ...f, [key]: value }))
//     setPage(0)
//   }

//   // Showrooms (location filter + create form)
//   const fetchShowrooms = useCallback(
//     async ({ q }) =>
//       showrooms
//         .filter((s) => s.name.toLowerCase().includes((q || '').toLowerCase()))
//         .map((s) => ({ id: s.id, name: s.name, label: s.name })),
//     [showrooms]
//   )

//   // Cash accounts — only TILLs, filtered by selected showroom
//   const fetchCashAccounts = useCallback(async ({ q }) => {
//     const locationId = form.locationId?.id
//     if (!locationId) return []

//     const res = await accountApi.listCashAccounts({
//       q: q || undefined,
//       kind: ['TILL'],
//       status: 'ACTIVE',
//       locationId,
//     })
//     return (res?.data || []).map((c) => ({
//       id: c.id,
//       name: c.name,
//       code: c.code,
//       label: `${c.code} · ${c.name}`,
//     }))
//   }, [form.locationId])

//   // Bank accounts — filtered by selected showroom
//   const fetchBankAccounts = useCallback(async ({ q }) => {
//     const locationId = form.locationId?.id
//     if (!locationId) return []

//     const res = await accountApi.listBankAccounts({
//       q: q || undefined,
//       status: 'ACTIVE',
//       locationId,
//     })
//     return (res?.data || []).map((b) => ({
//       id: b.id,
//       name: b.accountName || b.bankName,
//       code: b.accountNumberMasked || b.code,
//       label: `${b.bankName} · ${b.accountNumberMasked || b.accountNumber}`,
//     }))
//   }, [form.locationId])

//   // When showroom changes, clear dependent selections
//   const onShowroomChange = (v) => {
//     setForm((f) => ({
//       ...f,
//       locationId: v,
//       cashAccountId: null,
//       bankAccountId: null,
//     }))
//   }

//   // Load list
//   useEffect(() => {
//     if (tab !== 'list') return
//     let cancelled = false
//     setLoading(true)

//     const q = { page, size: PAGE_SIZE }
//     if (debouncedSearch) q.q = debouncedSearch
//     Object.entries(filters).forEach(([k, v]) => {
//       if (v == null || v === '') return
//       q[k] = typeof v === 'object' ? v.id : v
//     })

//     accountApi
//       .listCashLodgements(q)
//       .then((res) => !cancelled && setData(res?.data || null))
//       .catch((e) => !cancelled && showToast('Could not load lodgements', e.message, true))
//       .finally(() => !cancelled && setLoading(false))

//     return () => { cancelled = true }
//   }, [tab, page, debouncedSearch, filters, showToast])

//   const rows = data?.items || []
//   const totalItems = data?.totalItems || 0
//   const totalPages = data?.totalPages || 1

//   const stats = useMemo(() => {
//     const takings = rows.reduce((n, r) => n + Number(r.takings || 0), 0)
//     const banked = rows.reduce((n, r) => n + Number(r.banked || 0), 0)
//     const retained = rows.reduce((n, r) => n + Number(r.retained || 0), 0)
//     const pending = rows.filter((r) => String(r.status).toUpperCase() !== 'CONFIRMED').length
//     return [
//       { label: 'Cash takings', value: moneyShort(takings), delta: `${rows.length} on page` },
//       { label: 'Amount banked', value: moneyShort(banked) },
//       { label: 'Retained as float', value: moneyShort(retained) },
//       { label: 'Awaiting confirmation', value: String(pending), tone: pending ? 'warning' : undefined },
//     ]
//   }, [rows])

//   /* ---------------- Actions ---------------- */
//   async function doConfirm(id) {
//     setBusy(true)
//     try {
//       await accountApi.confirmCashLodgement(id)
//       showToast('Lodgement confirmed', 'Bank account has been credited.')
//       setConfirmId(null)
//       setData((d) => d && { ...d, items: d.items.map((r) => (r.id === id ? { ...r, status: 'CONFIRMED' } : r)) })
//       if (open?.id === id) setOpen((o) => o && { ...o, status: 'CONFIRMED' })
//     } catch (e) {
//       showToast('Could not confirm', e.message, true)
//     } finally {
//       setBusy(false)
//     }
//   }

//   async function doReject() {
//     if (!rejectId || !rejectReason.trim()) return
//     setBusy(true)
//     try {
//       await accountApi.rejectCashLodgement(rejectId, rejectReason.trim())
//       showToast('Lodgement rejected', 'Flagged to management.')
//       setRejectId(null)
//       setRejectReason('')
//       setData((d) => d && { ...d, items: d.items.map((r) => (r.id === rejectId ? { ...r, status: 'REJECTED' } : r)) })
//     } catch (e) {
//       showToast('Could not reject', e.message, true)
//     } finally {
//       setBusy(false)
//     }
//   }

//   async function doCreate() {
//     const { locationId, depositDate, takings, banked, bankAccountId, tellerReference, cashAccountId } = form
//     if (!locationId || !depositDate || !takings || !banked || !bankAccountId) {
//       return showToast('Missing fields', 'Location, date, amounts and bank account are required.', true)
//     }
//     setBusy(true)
//     try {
//       await accountApi.createCashLodgement({
//         locationId: locationId.id,
//         cashAccountId: cashAccountId?.id,
//         depositDate,
//         takings: Number(takings),
//         banked: Number(banked),
//         bankAccountId: bankAccountId.id,
//         tellerReference: tellerReference || undefined,
//       })
//       showToast('Lodgement recorded', 'Cash has left the till.')
//       setTab('list')
//       setPage(0)
//       setForm({
//         locationId: null,
//         cashAccountId: null,
//         depositDate: new Date().toISOString().slice(0, 10),
//         takings: '',
//         banked: '',
//         bankAccountId: null,
//         tellerReference: '',
//       })
//     } catch (e) {
//       showToast('Could not create lodgement', e.message, true)
//     } finally {
//       setBusy(false)
//     }
//   }

//   /* ---------------- Columns ---------------- */
//   const columns = [
//     { key: 'date', label: 'Deposit date', width: 130, render: (r) => fmtDate(r.date) },
//     { key: 'ref', label: 'Reference', width: 120, mono: true },
//     { key: 'location', label: 'Showroom', width: 180, render: (r) => r.location?.name || '—' },
//     { key: 'takings', label: 'Cash takings', width: 140, align: 'right', mono: true, render: (r) => money(r.takings || 0) },
//     { key: 'banked', label: 'Amount banked', width: 150, align: 'right', mono: true, render: (r) => money(r.banked || 0) },
//     {
//       key: 'retained', label: 'Retained', width: 130, align: 'right', mono: true,
//       render: (r) => (r.retained ? money(r.retained) : '—'),
//     },
//     { key: 'bank', label: 'Bank', width: 160, render: (r) => r.bank || '—' },
//     { key: 'account', label: 'Account', width: 140, mono: true, render: (r) => r.accountNumberMasked || '—' },
//     { key: 'depositedBy', label: 'Deposited by', width: 150, render: (r) => r.depositedBy?.name || '—' },
//     {
//       key: 'teller', label: 'Teller ref.', width: 130, mono: true,
//       render: (r) => r.teller || <span style={{ color: 'var(--text-subtle)' }}>—</span>,
//     },
//     {
//       key: 'status', label: 'Status', width: 140,
//       render: (r) => (
//         <Badge tone={r.status === 'CONFIRMED' ? 'success' : r.status === 'REJECTED' ? 'danger' : 'warning'}>
//           {pretty(r.status)}
//         </Badge>
//       ),
//     },
//     {
//       key: 'actions', label: '', width: 220, sortable: false,
//       render: (r) => (
//         <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
//           <Button size="sm" variant="secondary" iconLeft="eye" onClick={() => setOpen(r)}>View</Button>
//           {r.status !== 'CONFIRMED' && r.status !== 'REJECTED' && (
//             <>
//               <Button size="sm" variant="secondary" iconLeft="check" onClick={() => setConfirmId(r.id)}>Confirm</Button>
//               <Button size="sm" variant="secondary" iconLeft="ban" onClick={() => { setRejectId(r.id); setRejectReason('') }}>Reject</Button>
//             </>
//           )}
//         </div>
//       ),
//     },
//   ]

//   const filterRow = (
//     <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
//       <SearchableSelect
//         label="Showroom"
//         value={filters.locationId || null}
//         onChange={(v) => setFilter('locationId', v)}
//         fetcher={fetchShowrooms}
//         placeholder="All showrooms"
//         width={220}
//       />
//       <SearchableSelect
//         label="Bank account"
//         value={filters.bankAccountId || null}
//         onChange={(v) => setFilter('bankAccountId', v)}
//         fetcher={fetchBankAccounts}
//         placeholder="All banks"
//         width={240}
//       />
//       <Select
//         label="Status"
//         options={[
//           { value: '', label: 'All' },
//           { value: 'CONFIRMED', label: 'Confirmed' },
//           { value: 'PENDING', label: 'Pending' },
//           { value: 'REJECTED', label: 'Rejected' },
//         ]}
//         value={filters.status || ''}
//         onChange={(v) => setFilter('status', val(v))}
//         style={{ width: 150 }}
//       />
//       <Input label="From" type="date" value={filters.from || ''} onChange={(e) => setFilter('from', val(e))} style={{ width: 140 }} />
//       <Input label="To" type="date" value={filters.to || ''} onChange={(e) => setFilter('to', val(e))} style={{ width: 140 }} />
//       <Button variant="ghost" onClick={() => { setFilters({}); setSearch(''); setPage(0) }}>Clear</Button>
//     </div>
//   )

//   /* ---------------- Create form ---------------- */
//   if (tab === 'create') {
//     return (
//       <FormShell
//         crumbs={[moduleLabel, parentLabel, 'New lodgement']}
//         title="Record cash lodgement"
//         icon="landmark"
//         description="Cash leaves the till now. Banked + retained = takings."
//         submitLabel="Record lodgement"
//         loading={busy}
//         onSubmit={doCreate}
//         onCancel={() => setTab('list')}
//         headerActions={
//           <Button variant="ghost" iconLeft="arrow-left" onClick={() => setTab('list')}>Back</Button>
//         }
//       >
//         <Panel title="Lodgement">
//           <FieldSet columns={2}>
//             <SearchableSelect
//               label="Showroom *"
//               value={form.locationId}
//               onChange={onShowroomChange}
//               fetcher={fetchShowrooms}
//               placeholder="Select showroom…"
//             />
//             <SearchableSelect
//               key={form.locationId?.id || 'no-showroom'}
//               label="Till (cash account)"
//               value={form.cashAccountId}
//               onChange={(v) => setForm((f) => ({ ...f, cashAccountId: v }))}
//               fetcher={fetchCashAccounts}
//               placeholder={form.locationId ? 'Select till…' : 'Select a showroom first'}
//               disabled={!form.locationId}
//             />
//             <Input
//               label="Deposit date *"
//               type="date"
//               value={form.depositDate}
//               onChange={(e) => setForm((f) => ({ ...f, depositDate: val(e) }))}
//             />
//             <Input
//               label="Cash takings *"
//               type="number"
//               value={form.takings}
//               onChange={(e) => setForm((f) => ({ ...f, takings: val(e) }))}
//               placeholder="0.00"
//             />
//             <Input
//               label="Amount banked *"
//               type="number"
//               value={form.banked}
//               onChange={(e) => setForm((f) => ({ ...f, banked: val(e) }))}
//               placeholder="0.00"
//             />
//             <SearchableSelect
//               key={form.locationId?.id || 'no-showroom-bank'}
//               label="Bank account *"
//               value={form.bankAccountId}
//               onChange={(v) => setForm((f) => ({ ...f, bankAccountId: v }))}
//               fetcher={fetchBankAccounts}
//               placeholder={form.locationId ? 'Select bank account…' : 'Select a showroom first'}
//               disabled={!form.locationId}
//             />
//             <Input
//               label="Teller reference"
//               value={form.tellerReference}
//               onChange={(e) => setForm((f) => ({ ...f, tellerReference: val(e) }))}
//               placeholder="Optional"
//             />
//           </FieldSet>
//         </Panel>
//       </FormShell>
//     )
//   }

//   /* ---------------- Detail view ---------------- */
//   if (open) {
//     return (
//       <>
//         <FormShell
//           wide
//           crumbs={[moduleLabel, parentLabel, open.ref]}
//           title={`${open.ref} — ${open.location?.name || '—'}`}
//           icon="landmark"
//           description={`Deposited ${fmtDate(open.date)}`}
//           submitLabel={null}
//           onCancel={() => setOpen(null)}
//           headerActions={
//             <div style={{ display: 'flex', gap: 8 }}>
//               {open.status !== 'CONFIRMED' && open.status !== 'REJECTED' && (
//                 <>
//                   <Button iconLeft="check" onClick={() => setConfirmId(open.id)}>Confirm</Button>
//                   <Button variant="secondary" iconLeft="ban" onClick={() => { setRejectId(open.id); setRejectReason('') }}>Reject</Button>
//                 </>
//               )}
//               <Button variant="ghost" iconLeft="arrow-left" onClick={() => setOpen(null)}>Back</Button>
//             </div>
//           }
//           aside={
//             <Panel title="Summary">
//               <MetaRow label="Status" value={<Badge tone={open.status === 'CONFIRMED' ? 'success' : open.status === 'REJECTED' ? 'danger' : 'warning'}>{pretty(open.status)}</Badge>} />
//               <MetaRow label="Takings" value={money(open.takings || 0)} mono />
//               <MetaRow label="Banked" value={money(open.banked || 0)} mono />
//               <MetaRow label="Retained" value={money(open.retained || 0)} mono />
//             </Panel>
//           }
//         >
//           <Panel title="Details">
//             <FieldSet columns={2}>
//               <MetaRow label="Reference" value={open.ref} mono />
//               <MetaRow label="Date" value={fmtDate(open.date)} />
//               <MetaRow label="Showroom" value={open.location?.name || '—'} />
//               <MetaRow label="Cash account" value={open.cashAccountCode || '—'} mono />
//               <MetaRow label="Bank" value={open.bank || '—'} />
//               <MetaRow label="Account" value={open.accountNumberMasked || '—'} mono />
//               <MetaRow label="Deposited by" value={open.depositedBy?.name || '—'} />
//               <MetaRow label="Teller" value={open.teller || '—'} mono />
//               {open.confirmedBy && <MetaRow label="Confirmed by" value={open.confirmedBy.name} />}
//               {open.confirmedAt && <MetaRow label="Confirmed at" value={fmtDate(open.confirmedAt)} />}
//               {open.rejectionReason && <MetaRow label="Rejection reason" value={open.rejectionReason} />}
//             </FieldSet>
//           </Panel>
//         </FormShell>

//         <Dialog open={!!confirmId} title="Confirm lodgement?" onClose={() => setConfirmId(null)} footer={
//           <>
//             <Button variant="secondary" onClick={() => setConfirmId(null)} disabled={busy}>Cancel</Button>
//             <Button iconLeft="check" onClick={() => doConfirm(confirmId)} disabled={busy}>{busy ? 'Confirming…' : 'Confirm'}</Button>
//           </>
//         }>
//           This will credit the bank account. The cash is not returned to the till.
//         </Dialog>

//         <Dialog open={!!rejectId} title="Reject lodgement?" onClose={() => setRejectId(null)} footer={
//           <>
//             <Button variant="secondary" onClick={() => setRejectId(null)} disabled={busy}>Cancel</Button>
//             <Button variant="danger" onClick={doReject} disabled={!rejectReason.trim() || busy}>{busy ? 'Rejecting…' : 'Reject'}</Button>
//           </>
//         }>
//           <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
//             <div style={{ color: 'var(--text-muted)' }}>The bank never received it. Cash is not put back into the till.</div>
//             <Input label="Reason *" value={rejectReason} onChange={(e) => setRejectReason(val(e))} placeholder="Why is this being rejected?" />
//           </div>
//         </Dialog>
//       </>
//     )
//   }

//   /* ---------------- List ---------------- */
//   return (
//     <>
//       {loading && <Loader overlay label="Loading lodgements…" />}
//       <RegisterShell
//         wide
//         crumbs={[moduleLabel, parentLabel]}
//         title={leaf?.label || 'Cash Transfer History'}
//         icon={leaf?.icon}
//         description="Physical cash realised from daily sales and deposited into the bank."
//         createLabel="Record lodgement"
//         onCreate={() => setTab('create')}
//         searchPlaceholder="Search by reference, showroom or depositor…"
//         search={search}
//         onSearch={setSearch}
//         filters={filterRow}
//         stats={stats}
//         columns={columns}
//         rows={rows}
//         pagination={{
//           page,
//           pageCount: totalPages,
//           pageSize: PAGE_SIZE,
//           total: totalItems,
//           onPage: setPage,
//         }}
//         onRowClick={setOpen}
//         emptyTitle="No lodgements found"
//         emptyDescription="Change the filters or record a new cash lodgement."
//         footnote="Confirmed deposits credit the bank account and appear as an outflow from the showroom cash account."
//       />

//       <Dialog open={!!confirmId} title="Confirm lodgement?" onClose={() => setConfirmId(null)} footer={
//         <>
//           <Button variant="secondary" onClick={() => setConfirmId(null)} disabled={busy}>Cancel</Button>
//           <Button iconLeft="check" onClick={() => doConfirm(confirmId)} disabled={busy}>{busy ? 'Confirming…' : 'Confirm'}</Button>
//         </>
//       }>
//         This will credit the bank account. The cash is not returned to the till.
//       </Dialog>

//       <Dialog open={!!rejectId} title="Reject lodgement?" onClose={() => setRejectId(null)} footer={
//         <>
//           <Button variant="secondary" onClick={() => setRejectId(null)} disabled={busy}>Cancel</Button>
//           <Button variant="danger" onClick={doReject} disabled={!rejectReason.trim() || busy}>{busy ? 'Rejecting…' : 'Reject'}</Button>
//         </>
//       }>
//         <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
//           <div style={{ color: 'var(--text-muted)' }}>The bank never received it. Cash is not put back into the till.</div>
//           <Input label="Reason *" value={rejectReason} onChange={(e) => setRejectReason(val(e))} placeholder="Why is this being rejected?" />
//         </div>
//       </Dialog>
//     </>
//   )
// }

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { RegisterShell } from '../shells/RegisterShell.jsx'
import { FormShell } from '../shells/FormShell.jsx'
import { Panel, MetaRow, FieldSet } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmtDate, money, moneyShort } from '../utils.js'
import AccountApi from '../../api/AccountApi.js'
import ShowroomApi from '../../api/ShowroomApi.js'

const accountApi = new AccountApi()
const showroomApi = new ShowroomApi()

const PAGE_SIZE = 20

const pretty = (s) =>
  String(s || '').toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

const val = (e) => (e?.target ? e.target.value : e?.value ?? e)

export default function CashTransferHistory({ leaf, moduleLabel, parentLabel }) {
  const { showToast } = useStore()

  const [tab, setTab] = useState('list')
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filters, setFilters] = useState({})
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showrooms, setShowrooms] = useState([])
  const [busy, setBusy] = useState(false)

  const [open, setOpen] = useState(null)
  const [confirmId, setConfirmId] = useState(null)
  const [rejectId, setRejectId] = useState(null)
  const [rejectReason, setRejectReason] = useState('')

  const [form, setForm] = useState({
    locationId: null,
    cashAccountId: null,
    depositDate: new Date().toISOString().slice(0, 10),
    takings: '',
    banked: '',
    bankAccountId: null,
    tellerReference: '',
  })

  useEffect(() => {
    showroomApi
      .listShowrooms({ status: ['ACTIVE'] })
      .then((r) => setShowrooms(r?.data?.items || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(0)
    }, 350)
    return () => clearTimeout(t)
  }, [search])

  const setFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }))
    setPage(0)
  }

  const fetchShowrooms = useCallback(
    async ({ q }) =>
      showrooms
        .filter((s) => s.name.toLowerCase().includes((q || '').toLowerCase()))
        .map((s) => ({ id: s.id, name: s.name, label: s.name })),
    [showrooms]
  )

  // List-page bank accounts (no forced location)
  const fetchBankAccountsForList = useCallback(async ({ q }) => {
    const res = await accountApi.listBankAccounts({
      q: q || undefined,
      status: 'ACTIVE',
      locationId: filters.locationId?.id,
    })
    return (res?.data || []).map((b) => ({
      id: b.id,
      name: b.accountName || b.bankName,
      code: b.accountNumberMasked || b.code,
      label: `${b.bankName} · ${b.accountNumberMasked || b.accountNumber}`,
    }))
  }, [filters.locationId])

  // Create-form cash accounts (TILL only, filtered by selected showroom)
  const fetchCashAccountsForForm = useCallback(async ({ q }) => {
    const locationId = form.locationId?.id
    if (!locationId) return []

    const res = await accountApi.listCashAccounts({
      q: q || undefined,
      kind: ['TILL'],
      status: 'ACTIVE',
      locationId,
    })
    return (res?.data || []).map((c) => ({
      id: c.id,
      name: c.name,
      code: c.code,
      label: `${c.code} · ${c.name}`,
    }))
  }, [form.locationId])

  // Create-form bank accounts (filtered by selected showroom)
  const fetchBankAccountsForForm = useCallback(async ({ q }) => {
    const locationId = form.locationId?.id
    if (!locationId) return []

    const res = await accountApi.listBankAccounts({
      q: q || undefined,
      status: 'ACTIVE',
      locationId,
    })
    return (res?.data || []).map((b) => ({
      id: b.id,
      name: b.accountName || b.bankName,
      code: b.accountNumberMasked || b.code,
      label: `${b.bankName} · ${b.accountNumberMasked || b.accountNumber}`,
    }))
  }, [form.locationId])

  const onShowroomChange = (v) => {
    setForm((f) => ({
      ...f,
      locationId: v,
      cashAccountId: null,
      bankAccountId: null,
    }))
  }

  useEffect(() => {
    if (tab !== 'list') return
    let cancelled = false
    setLoading(true)

    const q = { page, size: PAGE_SIZE }
    if (debouncedSearch) q.q = debouncedSearch
    Object.entries(filters).forEach(([k, v]) => {
      if (v == null || v === '') return
      q[k] = typeof v === 'object' ? v.id : v
    })

    accountApi
      .listCashLodgements(q)
      .then((res) => !cancelled && setData(res?.data || null))
      .catch((e) => !cancelled && showToast('Could not load lodgements', e.message, true))
      .finally(() => !cancelled && setLoading(false))

    return () => { cancelled = true }
  }, [tab, page, debouncedSearch, filters, showToast])

  const rows = data?.items || []
  const totalItems = data?.totalItems || 0
  const totalPages = data?.totalPages || 1

  const stats = useMemo(() => {
    const takings = rows.reduce((n, r) => n + Number(r.takings || 0), 0)
    const banked = rows.reduce((n, r) => n + Number(r.banked || 0), 0)
    const retained = rows.reduce((n, r) => n + Number(r.retained || 0), 0)
    const pending = rows.filter((r) => String(r.status).toUpperCase() !== 'CONFIRMED').length
    return [
      { label: 'Cash takings', value: moneyShort(takings), delta: `${rows.length} on page` },
      { label: 'Amount banked', value: moneyShort(banked) },
      { label: 'Retained as float', value: moneyShort(retained) },
      { label: 'Awaiting confirmation', value: String(pending), tone: pending ? 'warning' : undefined },
    ]
  }, [rows])

  async function doConfirm(id) {
    setBusy(true)
    try {
      await accountApi.confirmCashLodgement(id)
      showToast('Lodgement confirmed', 'Bank account has been credited.')
      setConfirmId(null)
      setData((d) => d && { ...d, items: d.items.map((r) => (r.id === id ? { ...r, status: 'CONFIRMED' } : r)) })
      if (open?.id === id) setOpen((o) => o && { ...o, status: 'CONFIRMED' })
    } catch (e) {
      showToast('Could not confirm', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  async function doReject() {
    if (!rejectId || !rejectReason.trim()) return
    setBusy(true)
    try {
      await accountApi.rejectCashLodgement(rejectId, rejectReason.trim())
      showToast('Lodgement rejected', 'Flagged to management.')
      setRejectId(null)
      setRejectReason('')
      setData((d) => d && { ...d, items: d.items.map((r) => (r.id === rejectId ? { ...r, status: 'REJECTED' } : r)) })
    } catch (e) {
      showToast('Could not reject', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  async function doCreate() {
    const { locationId, depositDate, takings, banked, bankAccountId, tellerReference, cashAccountId } = form
    if (!locationId || !depositDate || !takings || !banked || !bankAccountId) {
      return showToast('Missing fields', 'Location, date, amounts and bank account are required.', true)
    }
    setBusy(true)
    try {
      await accountApi.createCashLodgement({
        locationId: locationId.id,
        cashAccountId: cashAccountId?.id,
        depositDate,
        takings: Number(takings),
        banked: Number(banked),
        bankAccountId: bankAccountId.id,
        tellerReference: tellerReference || undefined,
      })
      showToast('Lodgement recorded', 'Cash has left the till.')
      setTab('list')
      setPage(0)
      setForm({
        locationId: null,
        cashAccountId: null,
        depositDate: new Date().toISOString().slice(0, 10),
        takings: '',
        banked: '',
        bankAccountId: null,
        tellerReference: '',
      })
    } catch (e) {
      showToast('Could not create lodgement', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { key: 'date', label: 'Deposit date', width: 130, render: (r) => fmtDate(r.date) },
    { key: 'ref', label: 'Reference', width: 120, mono: true },
    { key: 'location', label: 'Showroom', width: 180, render: (r) => r.location?.name || '—' },
    { key: 'takings', label: 'Cash takings', width: 140, align: 'right', mono: true, render: (r) => money(r.takings || 0) },
    { key: 'banked', label: 'Amount banked', width: 150, align: 'right', mono: true, render: (r) => money(r.banked || 0) },
    {
      key: 'retained', label: 'Retained', width: 130, align: 'right', mono: true,
      render: (r) => (r.retained ? money(r.retained) : '—'),
    },
    { key: 'bank', label: 'Bank', width: 160, render: (r) => r.bank || '—' },
    { key: 'account', label: 'Account', width: 140, mono: true, render: (r) => r.accountNumberMasked || '—' },
    { key: 'depositedBy', label: 'Deposited by', width: 150, render: (r) => r.depositedBy?.name || '—' },
    {
      key: 'teller', label: 'Teller ref.', width: 130, mono: true,
      render: (r) => r.teller || <span style={{ color: 'var(--text-subtle)' }}>—</span>,
    },
    {
      key: 'status', label: 'Status', width: 140,
      render: (r) => (
        <Badge tone={r.status === 'CONFIRMED' ? 'success' : r.status === 'REJECTED' ? 'danger' : 'warning'}>
          {pretty(r.status)}
        </Badge>
      ),
    },
    {
      key: 'actions', label: '', width: 220, sortable: false,
      render: (r) => (
        <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
          <Button size="sm" variant="secondary" iconLeft="eye" onClick={() => setOpen(r)}>View</Button>
          {r.status !== 'CONFIRMED' && r.status !== 'REJECTED' && (
            <>
              <Button size="sm" variant="secondary" iconLeft="check" onClick={() => setConfirmId(r.id)}>Confirm</Button>
              <Button size="sm" variant="secondary" iconLeft="ban" onClick={() => { setRejectId(r.id); setRejectReason('') }}>Reject</Button>
            </>
          )}
        </div>
      ),
    },
  ]

  const filterRow = (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
      <SearchableSelect
        label="Showroom"
        value={filters.locationId || null}
        onChange={(v) => setFilter('locationId', v)}
        fetcher={fetchShowrooms}
        placeholder="All showrooms"
        width={220}
      />
      <SearchableSelect
        label="Bank account"
        value={filters.bankAccountId || null}
        onChange={(v) => setFilter('bankAccountId', v)}
        fetcher={fetchBankAccountsForList}
        placeholder="All banks"
        width={240}
      />
      <Select
        label="Status"
        options={[
          { value: '', label: 'All' },
          { value: 'CONFIRMED', label: 'Confirmed' },
          { value: 'PENDING', label: 'Pending' },
          { value: 'REJECTED', label: 'Rejected' },
        ]}
        value={filters.status || ''}
        onChange={(v) => setFilter('status', val(v))}
        style={{ width: 150 }}
      />
      <Input label="From" type="date" value={filters.from || ''} onChange={(e) => setFilter('from', val(e))} style={{ width: 140 }} />
      <Input label="To" type="date" value={filters.to || ''} onChange={(e) => setFilter('to', val(e))} style={{ width: 140 }} />
      <Button variant="ghost" onClick={() => { setFilters({}); setSearch(''); setPage(0) }}>Clear</Button>
    </div>
  )

  if (tab === 'create') {
    return (
      <FormShell
        crumbs={[moduleLabel, parentLabel, 'New lodgement']}
        title="Record cash lodgement"
        icon="landmark"
        description="Cash leaves the till now. Banked + retained = takings."
        submitLabel="Record lodgement"
        loading={busy}
        onSubmit={doCreate}
        onCancel={() => setTab('list')}
        headerActions={
          <Button variant="ghost" iconLeft="arrow-left" onClick={() => setTab('list')}>Back</Button>
        }
      >
        <Panel title="Lodgement">
          <FieldSet columns={2}>
            <SearchableSelect
              label="Showroom *"
              value={form.locationId}
              onChange={onShowroomChange}
              fetcher={fetchShowrooms}
              placeholder="Select showroom…"
            />
            <SearchableSelect
              label="Till (cash account)"
              value={form.cashAccountId}
              onChange={(v) => setForm((f) => ({ ...f, cashAccountId: v }))}
              fetcher={fetchCashAccountsForForm}
              placeholder={form.locationId ? 'Select till…' : 'Select a showroom first'}
              disabled={!form.locationId}
            />
            <Input
              label="Deposit date *"
              type="date"
              value={form.depositDate}
              onChange={(e) => setForm((f) => ({ ...f, depositDate: val(e) }))}
            />
            <Input
              label="Cash takings *"
              type="number"
              value={form.takings}
              onChange={(e) => setForm((f) => ({ ...f, takings: val(e) }))}
              placeholder="0.00"
            />
            <Input
              label="Amount banked *"
              type="number"
              value={form.banked}
              onChange={(e) => setForm((f) => ({ ...f, banked: val(e) }))}
              placeholder="0.00"
            />
            <SearchableSelect
              label="Bank account *"
              value={form.bankAccountId}
              onChange={(v) => setForm((f) => ({ ...f, bankAccountId: v }))}
              fetcher={fetchBankAccountsForForm}
              placeholder={form.locationId ? 'Select bank account…' : 'Select a showroom first'}
              disabled={!form.locationId}
            />
            <Input
              label="Teller reference"
              value={form.tellerReference}
              onChange={(e) => setForm((f) => ({ ...f, tellerReference: val(e) }))}
              placeholder="Optional"
            />
          </FieldSet>
        </Panel>
      </FormShell>
    )
  }

  if (open) {
    return (
      <>
        <FormShell
          wide
          crumbs={[moduleLabel, parentLabel, open.ref]}
          title={`${open.ref} — ${open.location?.name || '—'}`}
          icon="landmark"
          description={`Deposited ${fmtDate(open.date)}`}
          submitLabel={null}
          onCancel={() => setOpen(null)}
          headerActions={
            <div style={{ display: 'flex', gap: 8 }}>
              {open.status !== 'CONFIRMED' && open.status !== 'REJECTED' && (
                <>
                  <Button iconLeft="check" onClick={() => setConfirmId(open.id)}>Confirm</Button>
                  <Button variant="secondary" iconLeft="ban" onClick={() => { setRejectId(open.id); setRejectReason('') }}>Reject</Button>
                </>
              )}
              <Button variant="ghost" iconLeft="arrow-left" onClick={() => setOpen(null)}>Back</Button>
            </div>
          }
          aside={
            <Panel title="Summary">
              <MetaRow label="Status" value={<Badge tone={open.status === 'CONFIRMED' ? 'success' : open.status === 'REJECTED' ? 'danger' : 'warning'}>{pretty(open.status)}</Badge>} />
              <MetaRow label="Takings" value={money(open.takings || 0)} mono />
              <MetaRow label="Banked" value={money(open.banked || 0)} mono />
              <MetaRow label="Retained" value={money(open.retained || 0)} mono />
            </Panel>
          }
        >
          <Panel title="Details">
            <FieldSet columns={2}>
              <MetaRow label="Reference" value={open.ref} mono />
              <MetaRow label="Date" value={fmtDate(open.date)} />
              <MetaRow label="Showroom" value={open.location?.name || '—'} />
              <MetaRow label="Cash account" value={open.cashAccountCode || '—'} mono />
              <MetaRow label="Bank" value={open.bank || '—'} />
              <MetaRow label="Account" value={open.accountNumberMasked || '—'} mono />
              <MetaRow label="Deposited by" value={open.depositedBy?.name || '—'} />
              <MetaRow label="Teller" value={open.teller || '—'} mono />
              {open.confirmedBy && <MetaRow label="Confirmed by" value={open.confirmedBy.name} />}
              {open.confirmedAt && <MetaRow label="Confirmed at" value={fmtDate(open.confirmedAt)} />}
              {open.rejectionReason && <MetaRow label="Rejection reason" value={open.rejectionReason} />}
            </FieldSet>
          </Panel>
        </FormShell>

        <Dialog open={!!confirmId} title="Confirm lodgement?" onClose={() => setConfirmId(null)} footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmId(null)} disabled={busy}>Cancel</Button>
            <Button iconLeft="check" onClick={() => doConfirm(confirmId)} disabled={busy}>{busy ? 'Confirming…' : 'Confirm'}</Button>
          </>
        }>
          This will credit the bank account. The cash is not returned to the till.
        </Dialog>

        <Dialog open={!!rejectId} title="Reject lodgement?" onClose={() => setRejectId(null)} footer={
          <>
            <Button variant="secondary" onClick={() => setRejectId(null)} disabled={busy}>Cancel</Button>
            <Button variant="danger" onClick={doReject} disabled={!rejectReason.trim() || busy}>{busy ? 'Rejecting…' : 'Reject'}</Button>
          </>
        }>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ color: 'var(--text-muted)' }}>The bank never received it. Cash is not put back into the till.</div>
            <Input label="Reason *" value={rejectReason} onChange={(e) => setRejectReason(val(e))} placeholder="Why is this being rejected?" />
          </div>
        </Dialog>
      </>
    )
  }

  return (
    <>
      {loading && <Loader overlay label="Loading lodgements…" />}
      <RegisterShell
        wide
        crumbs={[moduleLabel, parentLabel]}
        title={leaf?.label || 'Cash Transfer History'}
        icon={leaf?.icon}
        description="Physical cash realised from daily sales and deposited into the bank."
        createLabel="Record lodgement"
        onCreate={() => setTab('create')}
        searchPlaceholder="Search by reference, showroom or depositor…"
        search={search}
        onSearch={setSearch}
        filters={filterRow}
        stats={stats}
        columns={columns}
        rows={rows}
        pagination={{
          page,
          pageCount: totalPages,
          pageSize: PAGE_SIZE,
          total: totalItems,
          onPage: setPage,
        }}
        onRowClick={setOpen}
        emptyTitle="No lodgements found"
        emptyDescription="Change the filters or record a new cash lodgement."
        footnote="Confirmed deposits credit the bank account and appear as an outflow from the showroom cash account."
      />

      <Dialog open={!!confirmId} title="Confirm lodgement?" onClose={() => setConfirmId(null)} footer={
        <>
          <Button variant="secondary" onClick={() => setConfirmId(null)} disabled={busy}>Cancel</Button>
          <Button iconLeft="check" onClick={() => doConfirm(confirmId)} disabled={busy}>{busy ? 'Confirming…' : 'Confirm'}</Button>
        </>
      }>
        This will credit the bank account. The cash is not returned to the till.
      </Dialog>

      <Dialog open={!!rejectId} title="Reject lodgement?" onClose={() => setRejectId(null)} footer={
        <>
          <Button variant="secondary" onClick={() => setRejectId(null)} disabled={busy}>Cancel</Button>
          <Button variant="danger" onClick={doReject} disabled={!rejectReason.trim() || busy}>{busy ? 'Rejecting…' : 'Reject'}</Button>
        </>
      }>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ color: 'var(--text-muted)' }}>The bank never received it. Cash is not put back into the till.</div>
          <Input label="Reason *" value={rejectReason} onChange={(e) => setRejectReason(val(e))} placeholder="Why is this being rejected?" />
        </div>
      </Dialog>
    </>
  )
}