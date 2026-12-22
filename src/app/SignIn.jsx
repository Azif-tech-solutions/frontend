import { useState } from 'react'
import { Button } from '../ds/components/core/Button.jsx'
import { Input } from '../ds/components/forms/Input.jsx'
import AuthShell from './AuthShell.jsx'
import { useStore } from './store.jsx'
import AuthApi from '../api/AuthApi.ts'
import Loader from '../ds/components/core/Loader.jsx'
import { validateEmail } from './validators.js'
import { rememberTemporaryPassword } from './temporaryPassword.js'
const authApi = new AuthApi()

/**
 * Forgot / set password. Also how a newly added member signs in for the first
 * time: the invite has no password, so they request a code and choose one.
 * Step 1 emails a code (forgot-password); step 2 sets the password (reset-password).
 */
function ResetPassword({ initialEmail, onDone, onCancel }) {
  const { showToast } = useStore()
  const [step, setStep] = useState('request')
  const [email, setEmail] = useState(initialEmail || '')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const requestCode = async () => {
    const e = {}
    const emailErr = validateEmail(email)
    if (emailErr) e.email = emailErr
    setErrors(e)
    if (Object.keys(e).length) return
    setLoading(true)
    try {
      await authApi.forgotPassword(email.trim())
      showToast('Check your email', `We sent a code to ${email.trim()}`)
      setStep('reset')
    } catch (err) {
      showToast('Could not send the code', err.message, true)
    } finally {
      setLoading(false)
    }
  }

  const resetPassword = async () => {
    const e = {}
    if (!code.trim()) e.code = 'Enter the code from your email'
    if (password.length < 6) e.password = 'Password must be at least 6 characters'
    if (confirm !== password) e.confirm = "Passwords don't match"
    setErrors(e)
    if (Object.keys(e).length) return
    setLoading(true)
    try {
      await authApi.resetPassword(code.trim(), password)
      showToast('Password set', 'Sign in with your new password')
      onDone(email.trim())
    } catch (err) {
      showToast('Could not set the password', err.message, true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div style={{ font: 'var(--type-h3)', letterSpacing: 'var(--ls-tight)', color: 'var(--text-strong)', marginBottom: 6 }}>
        {step === 'request' ? 'Forgot or set your password' : 'Choose a new password'}
      </div>
      <div style={{ font: 'var(--type-body)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)', marginBottom: 28 }}>
        {step === 'request'
          ? 'Enter your work email and we will send you a code. New members use this to set their first password.'
          : `Enter the code sent to ${email.trim()} and your new password.`}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {step === 'request' ? (
          <Input label="Work email" size="lg" type="email" iconLeft="mail" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" error={errors.email} onKeyDown={(e) => e.key === 'Enter' && requestCode()} />
        ) : (
          <>
            <Input label="Code" size="lg" iconLeft="key-round" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code from your email" error={errors.code} />
            <Input label="New password" size="lg" type="password" iconLeft="lock" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" error={errors.password} />
            <Input label="Confirm password" size="lg" type="password" iconLeft="lock" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} onKeyDown={(e) => e.key === 'Enter' && resetPassword()} />
          </>
        )}
        {loading ? <Loader label={step === 'request' ? 'Sending code…' : 'Saving password…'} /> : (
          <Button size="lg" fullWidth onClick={step === 'request' ? requestCode : resetPassword} style={{ marginTop: 6 }}>
            {step === 'request' ? 'Send code' : 'Set password'}
          </Button>
        )}
        {step === 'reset' && !loading && (
          <button onClick={requestCode} style={{ background: 'none', border: 'none', padding: 0, color: 'var(--text-link)', font: 'var(--type-caption)', fontWeight: 600, cursor: 'pointer' }}>Send the code again</button>
        )}
      </div>
      <div style={{ textAlign: 'center', marginTop: 20, font: 'var(--type-caption)', color: 'var(--text-muted)' }}>
        <button onClick={onCancel} style={{ background: 'none', border: 'none', padding: 0, color: 'var(--text-link)', font: 'inherit', fontWeight: 600, cursor: 'pointer' }}>Back to sign in</button>
      </div>
    </>
  )
}

export default function SignIn({ onSwitch }) {
  const { signIn,showToast } = useStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [resetting, setResetting] = useState(false)
  
  // const submit = () => {
  //   const e = {}
  //   if (!email.trim()) e.email = 'Email is requaaired'
  //   if (!password) e.password = 'Password is required'
  //   setErrors(e)
  //   if (Object.keys(e).length) return
  //   signIn({ email })
  // }

  const [loading, setLoading] = useState(false)

  const submit = async () => {
    const e = {}
    if (!email.trim()) e.email = 'Email is required'
    if (!password) e.password = 'Password is required'
    setErrors(e)
    if (Object.keys(e).length) return

    setLoading(true)
    try {
      const data = await authApi.login({ email, password })
      
      // Probe: a member signing in with an admin-issued temporary password gets
      // 403 PASSWORD_CHANGE_REQUIRED, which flags the forced password screen.
      try {
        await authApi.me()
      } catch (probeErr) {
        // Any other failure is left to the app's own requests to surface.
        if (probeErr?.code === 'PASSWORD_CHANGE_REQUIRED') rememberTemporaryPassword(password)
      }
      signIn({ email, userId: data.data.userId, tenantId: data.data.activeTenantId })
    } catch (err) {
      // console.log('login error')
      // console.log(err)
      // showToast(err)
      showToast('Login failed', err.message, true)
      setErrors({ password: err.status === 401 ? 'Invalid email or password' : err.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      caption="Run your business with clarity."
      captionSub="Track stock, branches and factories in one place — built for teams who'd rather spend time on the work than the paperwork.">
      {resetting ? (
        <ResetPassword
          initialEmail={email}
          onCancel={() => setResetting(false)}
          onDone={(doneEmail) => { setEmail(doneEmail); setPassword(''); setErrors({}); setResetting(false) }}
        />
      ) : (
      <>
      <div style={{ font: 'var(--type-h3)', letterSpacing: 'var(--ls-tight)', color: 'var(--text-strong)', marginBottom: 6 }}>Sign in</div>
      <div style={{ font: 'var(--type-body)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)', marginBottom: 28 }}>Welcome back — enter your details to continue.</div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Input label="Work email" size="lg" type="email" iconLeft="mail" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" error={errors.email} />
        <div>
          <Input label="Password" size="lg" type="password" iconLeft="lock" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" error={errors.password} onKeyDown={(e) => e.key === 'Enter' && submit()} />
          <div style={{ textAlign: 'right', marginTop: 8 }}>
            <a href="#" onClick={(e) => { e.preventDefault(); setResetting(true) }} style={{ font: 'var(--type-caption)' }}>Forgot password? / New member</a>
          </div>
        </div>
        {loading && <Loader label="Signing in..."   />}
        {loading ? null : <Button size="lg" fullWidth onClick={submit} style={{ marginTop: 6 }}>Sign in</Button>}
      </div>
      <div style={{ textAlign: 'center', marginTop: 20, font: 'var(--type-caption)', color: 'var(--text-muted)' }}>
        Don't have an account?{' '}
        <button onClick={onSwitch} style={{ background: 'none', border: 'none', padding: 0, color: 'var(--text-link)', font: 'inherit', fontWeight: 600, cursor: 'pointer' }}>Sign up</button>
      </div>
      </>
      )}
    </AuthShell>
  )
}
