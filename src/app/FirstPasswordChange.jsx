// FirstPasswordChange.jsx
// Shown instead of the app while the signed-in member still holds a temporary
// password an administrator issued (Members › Login details). The backend answers
// 403 PASSWORD_CHANGE_REQUIRED to almost every request until they choose their own.
import { useState } from 'react'
import { Button } from '../ds/components/core/Button.jsx'
import { Input } from '../ds/components/forms/Input.jsx'
import Loader from '../ds/components/core/Loader.jsx'
import AuthShell from './AuthShell.jsx'
import { useStore } from './store.jsx'
import AuthApi from '../api/AuthApi.ts'
import { rememberTemporaryPassword, recallTemporaryPassword } from './temporaryPassword.js'

const authApi = new AuthApi()

// Same rule as Change My Password (the PRD caps passwords at six characters).
const MIN_LENGTH = 4
const MAX_LENGTH = 6


export default function FirstPasswordChange() {
  const { user, showToast, setPasswordChangeRequired, logout } = useStore()
  const [current, setCurrent] = useState(recallTemporaryPassword)
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    const e = {}
    if (!current) e.current = 'Enter the temporary password you were given'
    if (next.length < MIN_LENGTH || next.length > MAX_LENGTH) e.next = `Use ${MIN_LENGTH}–${MAX_LENGTH} characters`
    else if (next === current) e.next = 'Choose a password different from the temporary one'
    if (confirm !== next) e.confirm = "Passwords don't match"
    setErrors(e)
    if (Object.keys(e).length) return

    setLoading(true)
    try {
      await authApi.changePassword({ currentPassword: current, newPassword: next })
      rememberTemporaryPassword('')
      setPasswordChangeRequired(false)
      showToast('Password set', 'Use your new password next time you sign in.')
    } catch (err) {
      if (err?.status === 400 || err?.status === 401) {
        setErrors({ current: 'Temporary password is incorrect' })
      }
      showToast('Could not set your password', err.message, true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      caption="Welcome aboard."
      captionSub="Your administrator set up your account. Choose your own password to continue.">
      <div style={{ font: 'var(--type-h3)', letterSpacing: 'var(--ls-tight)', color: 'var(--text-strong)', marginBottom: 6 }}>Set a new password</div>
      <div style={{ font: 'var(--type-body)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)', marginBottom: 28 }}>
        {user?.email ? `${user.email} — you` : 'You'} signed in with a temporary password. Choose your own before you continue.
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Input label="Temporary password" size="lg" type="password" iconLeft="key-round" value={current} onChange={(e) => setCurrent(e.target.value)} error={errors.current} />
        <Input label="New password" size="lg" type="password" iconLeft="lock" value={next} onChange={(e) => setNext(e.target.value)} placeholder={`${MIN_LENGTH}–${MAX_LENGTH} characters`} maxLength={MAX_LENGTH} error={errors.next} />
        <Input label="Confirm new password" size="lg" type="password" iconLeft="lock" value={confirm} onChange={(e) => setConfirm(e.target.value)} maxLength={MAX_LENGTH} error={errors.confirm} onKeyDown={(e) => e.key === 'Enter' && submit()} />
        {loading ? <Loader label="Saving password…" /> : (
          <Button size="lg" fullWidth onClick={submit} style={{ marginTop: 6 }}>Set password and continue</Button>
        )}
      </div>
      <div style={{ textAlign: 'center', marginTop: 20, font: 'var(--type-caption)', color: 'var(--text-muted)' }}>
        <button onClick={logout} style={{ background: 'none', border: 'none', padding: 0, color: 'var(--text-link)', font: 'inherit', fontWeight: 600, cursor: 'pointer' }}>Sign out</button>
      </div>
    </AuthShell>
  )
}
