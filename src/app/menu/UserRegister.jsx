// UserRegister.jsx
// Company members, backed by the tenant member API: list, invite (create),
// change role / location, suspend and restore. Full role-based access control
// is out of scope for Milestone 2 — roles come from the backend as they are.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge } from '../../ds/components/core/Badge.jsx'
import { Button } from '../../ds/components/core/Button.jsx'
import { Input } from '../../ds/components/forms/Input.jsx'
import { Select } from '../../ds/components/forms/Select.jsx'
import { Dialog } from '../../ds/components/feedback/Dialog.jsx'
import { RegisterShell } from '../shells/RegisterShell.jsx'
import { FormShell } from '../shells/FormShell.jsx'
import { Panel, FieldSet, MetaRow, Callout } from '../shells/Page.jsx'
import { useStore } from '../store.jsx'
import { fmtDate } from '../utils.js'
import { validateEmail } from '../validators.js'
import TenantApi from '../../api/TenantApi.ts'
import AuthApi from '../../api/AuthApi.ts'

const tenantApi = new TenantApi()
const authApi = new AuthApi()

const ROLE_TONE = { Administrator: 'danger', Management: 'brand', 'Accounts Personnel': 'info' }
const ALL_LOCATIONS = '' // the select value meaning "no location scope"
const SET_PASSWORD_NOTE =
  'New members set their own password: on the sign-in page they choose “Forgot password?”, enter this email, and use the code they receive.'

const STATUS_FILTER = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'SUSPENDED', label: 'Suspended' },
]

const typeLabel = (t) => (String(t).toUpperCase() === 'SHOWROOM' ? 'showroom' : 'factory')

/** Roles and locations (factories + showrooms) used by both the form and the edit dialog. */
function useMemberOptions() {
  const { showToast } = useStore()
  const [roles, setRoles] = useState([])
  const [locations, setLocations] = useState([])

  useEffect(() => {
    let cancelled = false
    tenantApi.getRoleList()
      .then(({ data }) => { if (!cancelled) setRoles(data || []) })
      .catch((e) => { if (!cancelled) showToast('Could not load roles', e.message, true) })
    // One list holding both factories and showrooms; a member's location may be either.
    authApi.listLocations()
      .then(({ data }) => { if (!cancelled) setLocations(data || []) })
      .catch((e) => { if (!cancelled) showToast('Could not load locations', e.message, true) })
    return () => { cancelled = true }
  }, [showToast])

  const roleOptions = useMemo(() => roles.map((r) => ({ value: r.id, label: r.name })), [roles])
  const locationOptions = useMemo(() => [
    { value: ALL_LOCATIONS, label: 'All locations' },
    ...locations.map((l) => ({ value: l.id, label: `${l.name} (${typeLabel(l.type)})` })),
  ], [locations])

  return { roles, roleOptions, locationOptions }
}

function MemberForm({ crumbs, onBack, onDone }) {
  const { showToast } = useStore()
  const { roles, roleOptions, locationOptions } = useMemberOptions()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [roleId, setRoleId] = useState('')
  const [locationId, setLocationId] = useState(ALL_LOCATIONS)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const role = roles.find((r) => r.id === roleId)

  const submit = async () => {
    const e = {}
    if (!name.trim()) e.name = 'Full name is required'
    const emailErr = validateEmail(email)
    if (emailErr) e.email = emailErr
    if (!roleId) e.role = 'Select the role this member will hold'
    setErrors(e)
    if (Object.keys(e).length) return

    setLoading(true)
    try {
      const { data } = await tenantApi.createTenantMember({
        displayName: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        roleId,
        locationId: locationId || undefined, // left out = all locations
      })
      showToast(`Member added — ${data?.displayName || name.trim()}`, SET_PASSWORD_NOTE)
      onDone?.()
    } catch (err) {
      showToast('Could not add member', err.message, true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <FormShell
      crumbs={crumbs}
      title="Add member"
      icon="user-round-cog"
      description="Add a person to this company and give them a role. The role decides what they can do; the location decides which factory or showroom they work in."
      headerActions={<Button variant="ghost" iconLeft="arrow-left" onClick={onBack}>Back to members</Button>}
      submitLabel="Add member"
      loading={loading}
      onSubmit={submit}
      onCancel={onBack}
      note={SET_PASSWORD_NOTE}
      aside={
        <Panel title="Role">
          {role ? (
            <>
              <MetaRow label="Role" value={role.name} />
              <MetaRow label="Permissions" value={String(role.permissions?.length ?? 0)} />
              {role.description && (
                <div style={{ marginTop: 12, font: 'var(--type-caption)', color: 'var(--text-muted)', lineHeight: 1.6 }}>{role.description}</div>
              )}
            </>
          ) : (
            <div style={{ font: 'var(--type-caption)', color: 'var(--text-subtle)' }}>Select a role to see what it grants.</div>
          )}
        </Panel>
      }
    >
      <Panel title="Member details">
        <FieldSet columns={2}>
          <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. C. Eze" error={errors.name} />
          <Input label="Email address" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" hint="They sign in with this email." error={errors.email} />
          <Input label="Phone number" hint="Optional" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+234 …" />
        </FieldSet>
      </Panel>

      <Panel title="Role & location" description="Pick a factory or showroom to limit them to it, or All locations for company-wide access.">
        <FieldSet columns={2}>
          <div>
            <Select label="Role" options={roleOptions} value={roleId} onChange={(e) => setRoleId(e.target.value)} placeholder="Select role…" />
            {errors.role && <div style={{ font: 'var(--type-caption)', color: 'var(--text-danger)', marginTop: 5 }}>{errors.role}</div>}
          </div>
          <Select label="Location" options={locationOptions} value={locationId} onChange={(e) => setLocationId(e.target.value)} />
        </FieldSet>
      </Panel>
    </FormShell>
  )
}

/** Change a member's role and location. Only the parts that changed are sent. */
function EditMemberDialog({ member, onClose, onSaved }) {
  const { showToast } = useStore()
  const { roleOptions, locationOptions } = useMemberOptions()
  const [roleId, setRoleId] = useState(member.role?.id || '')
  const [locationId, setLocationId] = useState(member.location?.id || ALL_LOCATIONS)
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    try {
      if (roleId && roleId !== member.role?.id) {
        await tenantApi.assignTenantMemberRole(member.userId, roleId)
      }
      if (locationId !== (member.location?.id || ALL_LOCATIONS)) {
        await tenantApi.setTenantMemberLocation(member.userId, locationId || null)
      }
      showToast(`Member updated — ${member.displayName}`)
      onSaved()
    } catch (err) {
      showToast('Could not update member', err.message, true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open
      width={480}
      title={`Edit ${member.displayName}`}
      description={member.email}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button iconLeft="check" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Select label="Role" options={roleOptions} value={roleId} onChange={(e) => setRoleId(e.target.value)} placeholder="Select role…" />
        <Select label="Location" options={locationOptions} value={locationId} onChange={(e) => setLocationId(e.target.value)} />
      </div>
    </Dialog>
  )
}

export default function UserRegister({ leaf, moduleLabel, parentLabel }) {
  const { showToast, user } = useStore()
  const [mode, setMode] = useState('list')
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [editing, setEditing] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const crumbs = [moduleLabel, parentLabel, leaf?.label].filter(Boolean)

  const reload = useCallback(() => setReloadKey((k) => k + 1), [])

  useEffect(() => {
    if (mode !== 'list') return
    let cancelled = false
    tenantApi.getTenantMemberList({ status: status || undefined, page: 0, size: 200 })
      .then(({ data }) => { if (!cancelled) setMembers(data?.items || []) })
      .catch((e) => { if (!cancelled) showToast('Could not load members', e.message, true) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [mode, status, reloadKey, showToast])

  const toggleStatus = async (m) => {
    const next = m.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
    setBusyId(m.userId)
    try {
      await tenantApi.changeTenantMemberStatus(m.userId, { status: next })
      showToast(`${m.displayName} ${next === 'ACTIVE' ? 'restored' : 'suspended'}`)
      reload()
    } catch (err) {
      showToast('Could not change status', err.message, true)
    } finally {
      setBusyId(null)
    }
  }

  if (mode === 'create') {
    return <MemberForm crumbs={crumbs} onBack={() => setMode('list')} onDone={() => { setLoading(true); setMode('list') }} />
  }

  const columns = [
    { key: 'name', label: 'Name', width: 200 },
    { key: 'email', label: 'Email', width: 230 },
    { key: 'phone', label: 'Phone', width: 150, mono: true },
    { key: 'role', label: 'Role', width: 180, render: (r) => <Badge tone={ROLE_TONE[r.role] || 'neutral'}>{r.role}</Badge> },
    { key: 'location', label: 'Location', width: 200 },
    { key: 'invited', label: 'Added', width: 150 },
    { key: 'status', label: 'Status', width: 120, render: (r) => <Badge tone={r.status === 'Active' ? 'success' : 'warning'}>{r.status}</Badge> },
    {
      key: 'action', label: 'Action', width: 210, sortable: false,
      render: (r) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <Button size="sm" variant="secondary" onClick={() => setEditing(r.member)}>Edit</Button>
          <Button size="sm" variant="secondary" disabled={r.self || busyId === r.member.userId} onClick={() => toggleStatus(r.member)}>
            {busyId === r.member.userId ? '…' : r.status === 'Active' ? 'Suspend' : 'Restore'}
          </Button>
        </div>
      ),
    },
  ]

  const rows = members.map((m) => ({
    member: m,
    self: m.userId === user.userId, // you cannot suspend yourself
    name: m.displayName,
    email: m.email,
    phone: m.phone || '—',
    role: m.role?.name || '—',
    location: m.location ? `${m.location.name}${m.location.type ? ` (${typeLabel(m.location.type)})` : ''}` : 'All locations',
    invited: m.invitedAt ? fmtDate(m.invitedAt).split(',')[0] : '—',
    status: m.status === 'ACTIVE' ? 'Active' : 'Suspended',
  }))
  const activeCount = rows.filter((r) => r.status === 'Active').length

  return (
    <>
      <RegisterShell
        wide
        crumbs={[moduleLabel, parentLabel]}
        title={leaf?.label || 'Members'}
        icon={leaf?.icon}
        description="The people who use this company’s account. Each member holds a role and, optionally, a single factory or showroom they work in."
        createLabel="Add member"
        onCreate={() => setMode('create')}
        searchPlaceholder="Search by name, email or role…"
        searchKeys={['name', 'email', 'role', 'location']}
        filters={
          <Select options={STATUS_FILTER} value={status} onChange={(e) => { setLoading(true); setStatus(e.target.value) }} placeholder="All statuses" style={{ width: 170 }} />
        }
        stats={[
          { label: 'Members', value: loading ? '…' : String(rows.length) },
          { label: 'Active', value: loading ? '…' : String(activeCount) },
          { label: 'Suspended', value: loading ? '…' : String(rows.length - activeCount), tone: rows.length - activeCount ? 'warning' : undefined },
          { label: 'Roles in use', value: loading ? '…' : String(new Set(rows.map((r) => r.role)).size) },
        ]}
        columns={columns}
        rows={rows}
        emptyTitle={loading ? 'Loading members…' : 'No members yet'}
        emptyDescription="Add a member and give them a role to let them sign in."
      >
        <Callout tone="info" title="How a new member signs in">{SET_PASSWORD_NOTE}</Callout>
      </RegisterShell>

      {editing && (
        <EditMemberDialog member={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />
      )}
    </>
  )
}
