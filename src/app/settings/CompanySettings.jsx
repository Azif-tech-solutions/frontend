// CompanySettings.jsx — Settings › Company Settings
// The company profile printed on every invoice, waybill and report
// (GET/PUT /settings/company), and the logo (PUT/DELETE /settings/company/logo).
// PUT replaces the whole profile, so the form always sends every field.
import { useEffect, useRef, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import Loader from '../../ds/components/core/Loader.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Page, Panel, FieldSet, MetaRow, Callout } from '../shells/Page.jsx'
import { PageHeader } from '../shells/PageHeader.jsx'
import { useStore } from '../store.jsx'
import { fmtDateTime } from '../utils.js'
import { validateTin, validateWebsite, validateEmail } from '../validators.js'
import SettingsApi from '../../api/SettingsApi.ts'
import InvoiceApi from '../../api/InvoiceApi.ts'

const settingsApi = new SettingsApi()
const invoiceApi = new InvoiceApi()

const FIELDS = [
  'tradingName', 'legalName', 'registrationNumber', 'tin', 'vatRegistrationNumber', 'nrsBusinessId',
  'businessDescription', 'email', 'phone', 'website', 'streetAddress', 'city', 'postalCode',
  'stateCode', 'lgaCode', 'countryCode', 'documentFooter', 'financialYearStartMonth',
]
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  .map((m, i) => ({ value: String(i + 1), label: m }))
const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/svg+xml']
const MAX_LOGO = 1024 * 1024
const FIELD_LABEL = { nrsBusinessId: 'NRS business ID', tin: 'TIN', vatRegistrationNumber: 'VAT registration number', legalName: 'Legal name', registrationNumber: 'Registration number', email: 'Email', city: 'City', stateCode: 'State', lgaCode: 'LGA', postalCode: 'Postal code' }
const val = (e) => (e?.target ? e.target.value : e)

/** The form's values from the server profile; every field is a string. */
function toForm(p) {
  const f = {}
  for (const k of FIELDS) f[k] = p?.[k] == null ? '' : String(p[k])
  if (!f.countryCode) f.countryCode = 'NG'
  if (!f.financialYearStartMonth) f.financialYearStartMonth = '1'
  return f
}

function validate(f) {
  const e = {}
  if (f.tradingName.trim().length < 2) e.tradingName = 'Trading name is required'
  if (!f.phone.trim()) e.phone = 'Phone is required'
  if (!f.streetAddress.trim()) e.streetAddress = 'Street address is required'
  if (f.tin.trim()) e.tin = validateTin(f.tin)
  e.website = validateWebsite(f.website)
  e.email = validateEmail(f.email, { required: false })
  if (!/^[A-Za-z]{2}$/.test(f.countryCode.trim())) e.countryCode = 'Two-letter country code, e.g. NG'
  if (f.businessDescription.length > 200) e.businessDescription = 'At most 200 characters'
  if (f.documentFooter.length > 500) e.documentFooter = 'At most 500 characters'
  return Object.fromEntries(Object.entries(e).filter(([, v]) => v))
}

/** Request body: empty optional fields are omitted (the server clears them). */
function toBody(f) {
  const body = {}
  for (const k of FIELDS) {
    const v = f[k].trim()
    if (k === 'financialYearStartMonth') body[k] = Number(v) || 1
    else if (k === 'countryCode') body[k] = v.toUpperCase()
    else if (v) body[k] = v
  }
  return body
}

export default function CompanySettings({ leaf, moduleLabel }) {
  const { updateCompany, showToast } = useStore()
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(null)
  const [touched, setTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const [logoBusy, setLogoBusy] = useState(false)
  const [states, setStates] = useState([])
  const [lgas, setLgas] = useState({ state: null, options: [] })
  const fileRef = useRef(null)

  function apply(p) {
    setProfile(p)
    setForm(toForm(p))
    setTouched(false)
    // Keep the name/address/phone the rest of the console shows in step.
    updateCompany({ name: p.tradingName || '', address: p.streetAddress || '', phone: p.phone || '', email: p.email || '', taxRegistrationNumber: p.tin || '' })
  }

  useEffect(() => {
    let cancelled = false
    settingsApi.RetrieveCompanyProfile()
      .then((res) => { if (!cancelled && res?.data) apply(res.data) })
      .catch((e) => !cancelled && showToast('Could not load company profile', e.message, true))
    invoiceApi.getStateList()
      .then((res) => { if (!cancelled) setStates((res?.data || []).map((s) => ({ value: s.code, label: s.name }))) })
      .catch(() => {})
    return () => { cancelled = true }
    // apply only sets state; run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showToast])

  const stateCode = form?.stateCode
  useEffect(() => {
    if (!stateCode) return
    let cancelled = false
    invoiceApi.getLGAList(stateCode)
      .then((res) => { if (!cancelled) setLgas({ state: stateCode, options: (res?.data || []).map((l) => ({ value: l.code, label: l.name })) }) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [stateCode])

  if (!form) {
    return (
      <Page>
        <PageHeader crumbs={[moduleLabel]} icon={leaf?.icon || 'building-2'} title={leaf?.label || 'Company Settings'} />
        <Loader label="Loading company profile…" />
      </Page>
    )
  }

  const errors = validate(form)
  const shownErrors = touched ? errors : {}
  const dirty = FIELDS.some((k) => form[k] !== toForm(profile)[k])
  const set = (k) => (e) => {
    const v = val(e)
    setTouched(true)
    setForm((f) => ({ ...f, [k]: v, ...(k === 'stateCode' ? { lgaCode: '' } : {}) }))
  }
  const lgaOptions = lgas.state === form.stateCode ? lgas.options : []
  const missing = profile?.nrsReadiness?.missing || []

  async function save() {
    setTouched(true)
    if (Object.keys(errors).length) return
    setSaving(true)
    try {
      const res = await settingsApi.updateCompany(toBody(form))
      if (res?.data) apply(res.data)
      showToast('Company profile saved', 'It is used on every new document from now on.')
    } catch (e) {
      showToast('Could not save company profile', e.message, true)
    } finally {
      setSaving(false)
    }
  }

  async function uploadLogo(file) {
    if (!file) return
    if (!LOGO_TYPES.includes(file.type)) return showToast('Unsupported file', 'Use PNG, JPEG, WebP, AVIF or SVG.', true)
    if (file.size > MAX_LOGO) return showToast('Logo is too large', 'The logo must be 1 MB or smaller.', true)
    setLogoBusy(true)
    try {
      const res = await settingsApi.uploadCompanyLogo(file)
      if (res?.data) setProfile(res.data)
      showToast('Logo uploaded', file.name)
    } catch (e) {
      showToast('Could not upload logo', e.message, true)
    } finally {
      setLogoBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function removeLogo() {
    setLogoBusy(true)
    try {
      const res = await settingsApi.removeCompanyLogo()
      setProfile(res?.data || { ...profile, hasLogo: false, logoUrl: null })
      showToast('Logo removed', 'Documents will print without a logo.')
    } catch (e) {
      showToast('Could not remove logo', e.message, true)
    } finally {
      setLogoBusy(false)
    }
  }

  return (
    <Page>
      {saving && <Loader overlay label="Saving…" />}
      <PageHeader
        crumbs={[moduleLabel]}
        icon={leaf?.icon || 'building-2'}
        title={leaf?.label || 'Company Settings'}
        description="The company record printed on every invoice, waybill and report: the name on the masthead, the address and the tax numbers."
        actions={
          <>
            <Button variant="secondary" onClick={() => { setForm(toForm(profile)); setTouched(false) }} disabled={!dirty || saving}>Discard</Button>
            <Button iconLeft="save" onClick={save} disabled={!dirty || saving}>Save changes</Button>
          </>
        }
      />

      {missing.length > 0 && (
        <Callout tone="warning" title="Not ready for NRS e-invoicing">
          Still missing: {missing.map((m) => FIELD_LABEL[m] || m).join(', ')}. Invoices can be issued, but cannot be submitted to NRS until these are filled in.
        </Callout>
      )}

      <Panel title="Identity">
        <FieldSet columns={2}>
          <Input label="Trading name *" value={form.tradingName} onChange={set('tradingName')} error={shownErrors.tradingName} />
          <Input label="Legal name" value={form.legalName} onChange={set('legalName')} placeholder="As registered with CAC" />
          <Input label="Registration number" value={form.registrationNumber} onChange={set('registrationNumber')} placeholder="e.g. RC-123456" />
          <Input label="Business description" value={form.businessDescription} onChange={set('businessDescription')} error={shownErrors.businessDescription} />
        </FieldSet>
      </Panel>

      <Panel title="Tax">
        <FieldSet columns={2}>
          <Input label="TIN" value={form.tin} onChange={set('tin')} error={shownErrors.tin} />
          <Input label="VAT registration number" value={form.vatRegistrationNumber} onChange={set('vatRegistrationNumber')} />
          <Input label="NRS business ID" value={form.nrsBusinessId} onChange={set('nrsBusinessId')} hint="Needed to submit invoices to NRS" />
          <Select label="Financial year starts in" options={MONTHS} value={form.financialYearStartMonth} onChange={set('financialYearStartMonth')} />
        </FieldSet>
      </Panel>

      <Panel title="Contact and address">
        <FieldSet columns={2}>
          <Input label="Phone *" value={form.phone} onChange={set('phone')} error={shownErrors.phone} />
          <Input label="Email" value={form.email} onChange={set('email')} error={shownErrors.email} />
          <Input label="Website" value={form.website} onChange={set('website')} placeholder="https://company.com" error={shownErrors.website} />
          <Input label="Street address *" value={form.streetAddress} onChange={set('streetAddress')} error={shownErrors.streetAddress} />
          <Select label="State" options={states} value={form.stateCode} onChange={set('stateCode')} placeholder="Choose a state" />
          <Select label="LGA" options={lgaOptions} value={form.lgaCode} onChange={set('lgaCode')} placeholder={form.stateCode ? 'Choose an LGA' : 'Choose a state first'} disabled={!form.stateCode} />
          <Input label="City" value={form.city} onChange={set('city')} />
          <Input label="Postal code" value={form.postalCode} onChange={set('postalCode')} />
          <Input label="Country code" value={form.countryCode} onChange={set('countryCode')} error={shownErrors.countryCode} />
        </FieldSet>
      </Panel>

      <Panel title="Documents">
        <Input label="Document footer" value={form.documentFooter} onChange={set('documentFooter')} placeholder="Printed at the bottom of invoices and waybills" error={shownErrors.documentFooter} />
      </Panel>

      <Panel
        title="Logo"
        description="PNG, JPEG, WebP, AVIF or SVG, up to 1 MB. Printed on documents."
        actions={
          <div style={{ display: 'flex', gap: 8 }}>
            <input ref={fileRef} type="file" accept={LOGO_TYPES.join(',')} style={{ display: 'none' }} onChange={(e) => uploadLogo(e.target.files?.[0])} />
            <Button variant="secondary" iconLeft="upload" onClick={() => fileRef.current?.click()} disabled={logoBusy}>{profile.hasLogo ? 'Replace logo' : 'Upload logo'}</Button>
            {profile.hasLogo && <Button variant="ghost" iconLeft="trash-2" onClick={removeLogo} disabled={logoBusy}>Remove</Button>}
          </div>
        }
      >
        {logoBusy ? (
          <Loader label="Working…" />
        ) : profile.hasLogo && profile.logoUrl ? (
          <img src={profile.logoUrl} alt="Company logo" style={{ maxHeight: 96, maxWidth: 280, objectFit: 'contain' }} />
        ) : (
          <div style={{ color: 'var(--text-muted)' }}>No logo uploaded.</div>
        )}
      </Panel>

      <Panel title="Record">
        <MetaRow label="NRS ready" value={profile.nrsReadiness?.ready ? <Badge tone="success">Yes</Badge> : <Badge tone="warning">No</Badge>} />
        <MetaRow label="Last updated" value={`${profile.updatedAt ? fmtDateTime(profile.updatedAt) : '—'}${profile.updatedBy?.name ? ` by ${profile.updatedBy.name}` : ''}`} />
      </Panel>
    </Page>
  )
}
