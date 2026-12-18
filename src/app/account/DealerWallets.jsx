// DealerWallets.jsx — Account › Dealer Wallets
// Fund a dealer's wallet (or a special customer's deposit), see every funding,
// and open any customer's wallet/deposit ledger with its running balance.
// Cash is credited at once; POS, transfer and cheque fundings wait for approval
// on Account › POS/Fund Transfer Confirmation.
// API: GET/POST /account/wallet-fundings, GET /customers/lookup,
//      GET /customers/{id}/ledger, POST /customers/{id}/wallet-adjustments,
//      POST /account/receipts/{id}/void, GET /account/receipts/{id}/receipt.pdf
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import SearchableSelect from '../../ds/components/core/SearchableSelect.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Segmented } from '../../ds/components/navigation/Segmented.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import { ReportShell } from '../shells/ReportShell.jsx'
import { MetaRow, Callout } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmt, fmtDate, fmtDateTime, money, moneyShort } from '../utils.js'
import { saveBlob } from '../download.js'
import AccountApi from '../../api/AccountApi.ts'
import CustomerApi from '../../api/CustomerApi.ts'
import AuthApi from '../../api/AuthApi.ts'

const accountApi = new AccountApi()
const customerApi = new CustomerApi()
const authApi = new AuthApi()
const PAGE_SIZE = 50

const TABS = [
  { value: 'fundings', label: 'Fundings', icon: 'wallet' },
  { value: 'ledger', label: 'Balances & ledger', icon: 'book-open' },
]

const CHANNELS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'POS', label: 'POS (card)' },
  { value: 'FUND_TRANSFER', label: 'Transfer' },
  { value: 'CHEQUE', label: 'Cheque' },
]
const CHANNEL_LABEL = Object.fromEntries(CHANNELS.map((c) => [c.value, c.label]))

const STATUS_FILTER = [
  { value: '', label: 'All' },
  { value: 'AWAITING_CONFIRMATION', label: 'Awaiting' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'DECLINED', label: 'Declined' },
  { value: 'VOIDED', label: 'Voided' },
]
const STATUS_LABEL = { AWAITING_CONFIRMATION: 'Awaiting confirmation', CONFIRMED: 'Confirmed', DECLINED: 'Declined', VOIDED: 'Voided' }
const STATUS_TONE = { AWAITING_CONFIRMATION: 'warning', CONFIRMED: 'success', DECLINED: 'danger', VOIDED: 'neutral' }

const BALANCE = [
  { value: 'WALLET', label: 'Wallet' },
  { value: 'DEPOSIT', label: 'Deposit' },
]

const val = (e) => (e?.target ? e.target.value : e)

// Dealers hold a wallet; special (project) customers hold a deposit.
const searchHolders = async ({ q }) => {
  const res = await customerApi.lookupCustomers({ q: q || undefined, types: 'AUTHORISED_DEALER,SPECIAL_CUSTOMER', limit: 30 })
  return res?.data || []
}
const searchAnyCustomer = async ({ q }) => {
  const res = await customerApi.lookupCustomers({ q: q || undefined, limit: 30 })
  return res?.data || []
}
const searchShowrooms = async ({ q }) => {
  const res = await authApi.listLocations()
  const needle = (q || '').toLowerCase()
  return (res?.data || []).filter((l) => l.type === 'SHOWROOM' && (!needle || `${l.name} ${l.code}`.toLowerCase().includes(needle)))
}
const customerLabel = (c) => `${c.label || c.name}${c.code ? ` · ${c.code}` : ''}`

/** Bank and cash accounts, as Select options. */
function useAccounts() {
  const [bank, setBank] = useState([])
  const [cash, setCash] = useState([])
  useEffect(() => {
    let cancelled = false
    accountApi.listBankAccounts({}).then((res) => {
      if (cancelled) return
      const list = Array.isArray(res?.data) ? res.data : res?.data?.items || []
      setBank(list.map((a) => ({ value: a.id, label: `${a.code ? `${a.code} · ` : ''}${a.bankName || a.accountName} ${a.accountNumberMasked || ''}`.trim() })))
    }).catch(() => {})
    accountApi.listCashAccounts({}).then((res) => {
      if (cancelled) return
      const list = Array.isArray(res?.data) ? res.data : res?.data?.items || []
      setCash(list.map((a) => ({ value: a.id, label: `${a.code ? `${a.code} · ` : ''}${a.name}${a.location?.name ? ` (${a.location.name})` : ''}`, locationId: a.location?.id })))
    }).catch(() => {})
    return () => { cancelled = true }
  }, [])
  return { bank, cash }
}

/* ------------------------------------------------------------------ */
/*  Fund a wallet / deposit                                            */
/* ------------------------------------------------------------------ */
function FundDialog({ open, onClose, onDone }) {
  const { showToast } = useStore()
  const accounts = useAccounts()
  const [customer, setCustomer] = useState(null)
  const [balanceType, setBalanceType] = useState('WALLET')
  const [channel, setChannel] = useState('CASH')
  const [amount, setAmount] = useState('')
  const [showroom, setShowroom] = useState(null)
  const [cashAccountId, setCashAccountId] = useState('')
  const [bankAccountId, setBankAccountId] = useState('')
  const [terminalRef, setTerminalRef] = useState('')
  const [payerReference, setPayerReference] = useState('')
  const [busy, setBusy] = useState(false)

  function pickCustomer(c) {
    setCustomer(c)
    if (c) setBalanceType(c.type === 'SPECIAL_CUSTOMER' ? 'DEPOSIT' : 'WALLET')
  }

  // Cash accounts at the chosen showroom first, so the till/safe that took the money is easy to find.
  const cashOptions = useMemo(
    () => (showroom ? accounts.cash.filter((a) => !a.locationId || a.locationId === showroom.id) : accounts.cash),
    [accounts.cash, showroom],
  )

  const missing = []
  if (!customer) missing.push('Customer')
  if (!(Number(amount) > 0)) missing.push('Amount')
  if (channel === 'CASH' && !cashAccountId) missing.push('Cash account that received the money')
  if (channel !== 'CASH' && !bankAccountId) missing.push('Bank account that received the money')
  if (channel === 'POS' && !terminalRef.trim()) missing.push('POS terminal reference')
  if ((channel === 'FUND_TRANSFER' || channel === 'CHEQUE') && !payerReference.trim()) missing.push(channel === 'CHEQUE' ? 'Cheque number' : 'Transfer reference')

  async function submit() {
    if (missing.length || busy) return
    setBusy(true)
    try {
      const body = { customerId: customer.id, balanceType, channel, amount: Number(amount) }
      if (showroom) body.locationId = showroom.id
      if (channel === 'CASH') body.cashAccountId = cashAccountId
      else body.receivingBankAccountId = bankAccountId
      if (channel === 'POS') body.terminalRef = terminalRef.trim()
      if (payerReference.trim()) body.payerReference = payerReference.trim()
      const res = await accountApi.createWalletFunding(body)
      const f = res?.data
      showToast(
        channel === 'CASH' ? 'Wallet credited' : 'Funding recorded — awaiting confirmation',
        `${money(Number(amount))} to ${customer.label || customer.name}${f?.ref ? ` · ${f.ref}` : ''}`,
      )
      onDone()
    } catch (e) {
      showToast('Could not fund the wallet', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      width={620}
      title="Fund a wallet or deposit"
      description="Dealers are credited to their wallet; special customers to their project deposit."
      onClose={() => !busy && onClose()}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button iconLeft="wallet" onClick={submit} disabled={busy || missing.length > 0}>{busy ? 'Saving…' : channel === 'CASH' ? 'Credit now' : 'Record funding'}</Button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <SearchableSelect label="Dealer or special customer *" value={customer} onChange={pickCustomer} fetcher={searchHolders} getOptionLabel={customerLabel} getOptionValue={(c) => c.id} placeholder="Search by name or code" width="100%" />
        {customer && (
          <div style={{ display: 'flex', gap: 18, font: 'var(--type-caption)', color: 'var(--text-muted)' }}>
            <span>Wallet: <strong style={{ color: 'var(--text-strong)' }}>{money(customer.walletBalance || 0)}</strong></span>
            <span>Deposit: <strong style={{ color: 'var(--text-strong)' }}>{money(customer.depositBalance || 0)}</strong></span>
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Select label="Credit to" options={BALANCE} value={balanceType} onChange={(e) => setBalanceType(val(e))} />
          <Input label="Amount (₦) *" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
        </div>
        <div>
          <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', marginBottom: 6 }}>Paid by</div>
          <Segmented options={CHANNELS} value={channel} onChange={setChannel} size="sm" />
        </div>
        <SearchableSelect label="Showroom" value={showroom} onChange={setShowroom} fetcher={searchShowrooms} getOptionLabel={(l) => l.name} getOptionValue={(l) => l.id} placeholder="Where the money was received" width="100%" />
        {channel === 'CASH' ? (
          <Select label="Cash account *" options={cashOptions} value={cashAccountId} onChange={(e) => setCashAccountId(val(e))} placeholder={cashOptions.length ? 'Till or safe that took the cash' : 'No cash accounts found'} />
        ) : (
          <Select label="Receiving bank account *" options={accounts.bank} value={bankAccountId} onChange={(e) => setBankAccountId(val(e))} placeholder={accounts.bank.length ? 'Account the money went into' : 'No bank accounts found'} />
        )}
        {channel === 'POS' && <Input label="POS terminal reference *" value={terminalRef} onChange={(e) => setTerminalRef(e.target.value)} placeholder="e.g. terminal ID or slip number" />}
        {channel !== 'CASH' && (
          <Input
            label={channel === 'CHEQUE' ? 'Cheque number *' : channel === 'FUND_TRANSFER' ? 'Transfer reference *' : 'Payer reference'}
            value={payerReference}
            onChange={(e) => setPayerReference(e.target.value)}
            placeholder="As it appears on the bank statement"
          />
        )}
        {channel !== 'CASH' && (
          <Callout tone="info" icon="hourglass">
            The wallet is credited only after the payment is approved on Account › POS/Fund Transfer Confirmation.
          </Callout>
        )}
        {missing.length > 0 && <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)' }}>Still needed: {missing.join(' · ')}</div>}
      </div>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ */
/*  Fundings tab                                                       */
/* ------------------------------------------------------------------ */
function FundingsTab({ leaf, moduleLabel, parentLabel, tab, onTabChange }) {
  const { showToast } = useStore()
  const [status, setStatus] = useState('')
  const [channel, setChannel] = useState('')
  const [customer, setCustomer] = useState(null)
  const [page, setPage] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [fundOpen, setFundOpen] = useState(false)
  const [voiding, setVoiding] = useState(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    accountApi
      .listWalletFundings({ status: status || undefined, channel: channel || undefined, customerId: customer?.id || undefined, page, size: PAGE_SIZE })
      .then((res) => { if (!cancelled) setResult(res?.data || null) })
      .catch((e) => !cancelled && showToast('Could not load wallet fundings', e.message, true))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [status, channel, customer?.id, page, refreshKey, showToast])

  async function downloadReceipt(f) {
    try {
      const blob = await accountApi.fetchReceiptPdf(f.receipt.id)
      saveBlob(blob, `${f.receipt.ref || f.ref}.pdf`, 'application/pdf')
    } catch (e) {
      showToast('Could not download receipt', e.message, true)
    }
  }

  async function doVoid() {
    if (!voiding || !reason.trim()) return
    setBusy(true)
    try {
      await accountApi.voidAccountReceipt(voiding.receipt.id, reason.trim())
      showToast('Funding voided', `${voiding.ref} · the wallet credit is reversed`)
      setVoiding(null)
      setRefreshKey((k) => k + 1)
    } catch (e) {
      showToast('Could not void funding', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  const s = result?.summary || {}
  const items = result?.items || []
  const first = (fn) => (v) => { setPage(0); fn(v) }

  const columns = [
    { key: 'ref', label: 'Ref', width: 90, mono: true },
    { key: 'date', label: 'Date', width: 160, render: (f) => fmtDateTime(f.date) },
    { key: 'customer', label: 'Customer', width: 220, render: (f) => `${f.customerName || f.customer?.name || '—'}${f.customerCode ? ` · ${f.customerCode}` : ''}` },
    { key: 'balanceType', label: 'Credit to', width: 100, render: (f) => (f.balanceType === 'DEPOSIT' ? 'Deposit' : 'Wallet') },
    { key: 'channel', label: 'Paid by', width: 120, render: (f) => CHANNEL_LABEL[f.channel] || f.channel },
    { key: 'amount', label: 'Amount', width: 140, align: 'right', mono: true, render: (f) => money(f.amount || 0) },
    { key: 'location', label: 'Showroom', width: 170, render: (f) => f.location?.name || '—' },
    { key: 'receipt', label: 'Receipt', width: 100, mono: true, render: (f) => f.receipt?.ref || '—' },
    { key: 'status', label: 'Status', width: 170, render: (f) => <Badge tone={STATUS_TONE[f.status] || 'neutral'}>{STATUS_LABEL[f.status] || f.status}</Badge> },
    { key: 'createdBy', label: 'Recorded by', width: 150, render: (f) => f.createdBy?.name || '—' },
    {
      key: 'actions', label: '', width: 200,
      render: (f) => (
        <div style={{ display: 'flex', gap: 6 }}>
          {f.receipt?.id && <Button size="sm" variant="ghost" iconLeft="download" onClick={(e) => { e.stopPropagation(); downloadReceipt(f) }}>Receipt</Button>}
          {f.receipt?.id && f.status !== 'VOIDED' && f.status !== 'DECLINED' && (
            <Button size="sm" variant="ghost" iconLeft="undo-2" onClick={(e) => { e.stopPropagation(); setVoiding(f); setReason('') }}>Void</Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel]}
      title={leaf?.label || 'Dealer Wallets'}
      icon={leaf?.icon}
      tabs={TABS}
      tab={tab}
      onTabChange={onTabChange}
      headerActions={<Button iconLeft="plus" onClick={() => setFundOpen(true)}>Fund a wallet</Button>}
      description="Credit dealers' wallets and special customers' deposits, and track every funding. Cash is credited at once; POS, transfer and cheque fundings are credited once approved on POS/Fund Transfer Confirmation."
      stats={[
        { label: 'Fundings', value: fmt(result?.totalItems || 0) },
        { label: 'Total funded', value: moneyShort(s.total || 0) },
        { label: 'Confirmed', value: moneyShort(s.confirmed || 0), tone: 'positive' },
        { label: 'Awaiting confirmation', value: moneyShort(s.awaiting || 0), tone: s.awaiting ? 'negative' : undefined },
      ]}
      columns={columns}
      rows={items.map((f) => ({ ...f, id: f.id }))}
      tableTitle="Wallet and deposit fundings"
      pagination={{ page, pageCount: result?.totalPages || 0, pageSize: PAGE_SIZE, total: result?.totalItems || 0, onPage: setPage }}
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
          <SearchableSelect label="Customer" value={customer} onChange={first(setCustomer)} fetcher={searchHolders} getOptionLabel={customerLabel} getOptionValue={(c) => c.id} placeholder="All customers" width={220} />
          <Select label="Paid by" options={[{ value: '', label: 'Any' }, ...CHANNELS]} value={channel} onChange={(e) => first(setChannel)(val(e))} style={{ width: 140 }} />
          <Segmented options={STATUS_FILTER} value={status} onChange={first(setStatus)} size="sm" />
        </div>
      }
      emptyTitle="No fundings yet"
      emptyDescription="Use “Fund a wallet” to credit a dealer."
    >
      {loading && <Loader label="Loading fundings…" />}
      <FundDialog open={fundOpen} onClose={() => setFundOpen(false)} onDone={() => { setFundOpen(false); setPage(0); setRefreshKey((k) => k + 1) }} />
      <Dialog
        open={!!voiding}
        title={`Void ${voiding?.ref || 'funding'}?`}
        description={voiding ? `${money(voiding.amount || 0)} to ${voiding.customerName}. The receipt is voided and the credit is taken back off the ${voiding.balanceType === 'DEPOSIT' ? 'deposit' : 'wallet'}.` : ''}
        onClose={() => !busy && setVoiding(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setVoiding(null)} disabled={busy}>Cancel</Button>
            <Button onClick={doVoid} disabled={busy || !reason.trim()}>{busy ? 'Voiding…' : 'Void funding'}</Button>
          </>
        }
      >
        <Input label="Reason *" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this funding being voided?" />
      </Dialog>
    </ReportShell>
  )
}

/* ------------------------------------------------------------------ */
/*  Ledger tab                                                         */
/* ------------------------------------------------------------------ */
function LedgerTab({ leaf, moduleLabel, parentLabel, tab, onTabChange }) {
  const { showToast } = useStore()
  const [customer, setCustomer] = useState(null)
  const [balanceType, setBalanceType] = useState('WALLET')
  const [page, setPage] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const [ledger, setLedger] = useState(null)
  const [adjustOpen, setAdjustOpen] = useState(false)
  const [direction, setDirection] = useState('CREDIT')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!customer?.id) return
    let cancelled = false
    customerApi
      .getCustomerLedger(customer.id, { balanceType, page, size: PAGE_SIZE })
      .then((res) => { if (!cancelled) setLedger(res?.data || null) })
      .catch((e) => !cancelled && showToast('Could not load the ledger', e.message, true))
    return () => { cancelled = true }
  }, [customer?.id, balanceType, page, refreshKey, showToast])

  const pick = useCallback((c) => { setCustomer(c); setLedger(null); setPage(0) }, [])

  async function adjust() {
    if (!(Number(amount) > 0) || !reason.trim() || !customer) return
    setBusy(true)
    try {
      await customerApi.adjustCustomerWallet(customer.id, { balanceType, direction, amount: Number(amount), reason: reason.trim() })
      showToast('Balance adjusted', `${direction === 'CREDIT' ? '+' : '−'}${money(Number(amount))} on ${customer.label || customer.name}'s ${balanceType.toLowerCase()}`)
      setAdjustOpen(false)
      setAmount('')
      setReason('')
      setRefreshKey((k) => k + 1)
    } catch (e) {
      showToast('Could not adjust balance', e.message, true)
    } finally {
      setBusy(false)
    }
  }

  const items = ledger?.items || []
  const columns = [
    { key: 'entryDate', label: 'Date', width: 120, render: (r) => fmtDate(r.entryDate) },
    { key: 'reference', label: 'Ref', width: 110, mono: true },
    { key: 'displayType', label: 'Type', width: 140, render: (r) => r.displayType || r.entryType },
    { key: 'description', label: 'Description', width: 300 },
    { key: 'paymentMethod', label: 'Method', width: 140, render: (r) => r.paymentMethod || '—' },
    { key: 'credit', label: 'In', width: 130, align: 'right', mono: true, render: (r) => (r.direction === 'CREDIT' ? <span style={{ color: 'var(--success)' }}>{money(r.amount)}</span> : '') },
    { key: 'debit', label: 'Out', width: 130, align: 'right', mono: true, render: (r) => (r.direction === 'DEBIT' ? <span style={{ color: 'var(--danger)' }}>{money(r.amount)}</span> : '') },
    { key: 'balanceAfter', label: 'Balance', width: 140, align: 'right', mono: true, render: (r) => money(r.balanceAfter) },
    { key: 'location', label: 'Location', width: 160, render: (r) => r.location?.name || '—' },
    { key: 'performedBy', label: 'By', width: 140, render: (r) => r.performedBy?.name || '—' },
  ]

  return (
    <ReportShell
      wide
      crumbs={[moduleLabel, parentLabel]}
      title={leaf?.label || 'Dealer Wallets'}
      icon={leaf?.icon}
      tabs={TABS}
      tab={tab}
      onTabChange={onTabChange}
      headerActions={customer ? <Button variant="secondary" iconLeft="sliders-horizontal" onClick={() => setAdjustOpen(true)}>Adjust balance</Button> : null}
      description="Pick a customer to see their wallet or deposit ledger: every credit and debit with the running balance. Administrators can post a correction with a reason."
      stats={customer && ledger ? [
        { label: 'Opening balance', value: money(ledger.openingBalance || 0) },
        { label: 'Money in', value: money(ledger.totalCredits || 0), tone: 'positive' },
        { label: 'Money out', value: money(ledger.totalDebits || 0) },
        { label: 'Current balance', value: money(ledger.closingBalance || 0) },
      ] : undefined}
      columns={columns}
      rows={items.map((r) => ({ ...r, id: r.id }))}
      tableTitle={customer ? `${customer.label || customer.name} — ${balanceType === 'DEPOSIT' ? 'deposit' : 'wallet'} ledger` : 'Ledger'}
      pagination={customer ? { page, pageCount: ledger?.totalPages || 0, pageSize: PAGE_SIZE, total: ledger?.totalItems || 0, onPage: setPage } : undefined}
      tableActions={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
          <SearchableSelect label="Customer" value={customer} onChange={pick} fetcher={searchAnyCustomer} getOptionLabel={customerLabel} getOptionValue={(c) => c.id} placeholder="Choose a customer" width={260} />
          <Segmented options={BALANCE} value={balanceType} onChange={(v) => { setPage(0); setBalanceType(v) }} size="sm" />
        </div>
      }
      emptyTitle={customer ? 'No entries yet' : 'Choose a customer'}
      emptyDescription={customer ? 'Nothing has been credited or debited on this balance.' : 'Pick a dealer or customer to see their ledger.'}
      footnote="Entries are oldest first. Corrections are recorded against the person who made them and cannot be deleted."
    >
      {customer && !ledger && <Loader label="Loading ledger…" />}
      <Dialog
        open={adjustOpen}
        title="Adjust balance"
        description={customer ? `${customer.label || customer.name} · ${balanceType === 'DEPOSIT' ? 'Deposit' : 'Wallet'} · current ${money(ledger?.closingBalance || 0)}` : ''}
        onClose={() => !busy && setAdjustOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAdjustOpen(false)} disabled={busy}>Cancel</Button>
            <Button onClick={adjust} disabled={busy || !(Number(amount) > 0) || !reason.trim()}>{busy ? 'Saving…' : 'Post adjustment'}</Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Segmented options={[{ value: 'CREDIT', label: 'Add (credit)' }, { value: 'DEBIT', label: 'Take off (debit)' }]} value={direction} onChange={setDirection} size="sm" />
          <Input label="Amount (₦) *" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <Input label="Reason *" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this correction needed?" />
          <MetaRow label="Note" value="Use Fund a wallet for money actually received. Adjustments are for corrections only." />
        </div>
      </Dialog>
    </ReportShell>
  )
}

export default function DealerWallets(props) {
  const [tab, setTab] = useState('fundings')
  return tab === 'ledger'
    ? <LedgerTab {...props} tab={tab} onTabChange={setTab} />
    : <FundingsTab {...props} tab={tab} onTabChange={setTab} />
}
