import { useState, useCallback,useEffect } from 'react'
import { Navigate, useNavigate, useLocation } from 'react-router-dom'
import { useStore } from './app/store.jsx'
import { IconButton } from './ds/components/core/IconButton.jsx'
import { Icon } from './ds/components/core/Icon.jsx'
import SignIn from './app/SignIn'
import SignUp from './app/SignUp'
import Onboarding from './app/Onboarding'
import FirstPasswordChange from './app/FirstPasswordChange'
import Sidebar from './app/Sidebar'
import Toast from './app/Toast'
import Placeholder from './app/shells/Placeholder.jsx'
import { screens } from './app/screens'
// import { navById, moduleById, parentLabelById } from './app/nav'
import { useNav } from './app/nav'
import { NavProvider } from './app/navContext.jsx'
import { initials } from './app/utils.js'
import Loader from './ds/components/core/Loader.jsx'
import AuthApi from './api/AuthApi.js'
import FactoryApi from './api/FactoryApi.js'
import SettingsApi from './api/SettingsApi.js'
// import SettingsApi from './api/SettingsApi.js'
// location.state is structured-cloned by the History API; a function or React
// element inside a target would throw. Strip to plain data.

const toPlain = (v) => {
  try { return JSON.parse(JSON.stringify(v)) } catch { return null }
}
const authApi=new AuthApi()
const factoryApi=new FactoryApi()
const settingsApi=new SettingsApi()
/** URL → the same three values the old useState calls held. */
function resolveRoute(pathname, state, navById, homeId = 'overview') {
  const params = state?.params || {}
  const segs = pathname.split('/').filter(Boolean)
  // "/" is the company overview, or the factory's own home inside the factory view.
  if (!segs.length) return { activeId: homeId, offNavLeaf: null, params, param: undefined }

  const [first, second, third, ...rest] = segs
  if (rest.length) return null
  const dec = (s) => (s == null ? undefined : decodeURIComponent(s))

  if (first === 'view') {
    if (!second) return null
    const view = decodeURIComponent(second)
    const leaf = state?.leaf || { id: view, view, label: view } // direct-link fallback
    return { activeId: leaf.id ?? view, offNavLeaf: leaf, params, param: dec(third) }
  }

  if (third) return null
  if (navById[first]) return { activeId: first, offNavLeaf: null, params, param: dec(second) }
  return null
}

export default function App() {
  const { loggedIn, passwordChangeRequired, company, updateCompany, overrideFactories, activeFactory, activeShowroom, exitLocation, showToast } = useStore()
  const [profileChecked, setProfileChecked] = useState(false)
  const { navById, moduleById, parentLabelById } = useNav()
  const routerNavigate = useNavigate()
  const { pathname, state } = useLocation()
  const [navOpen, setNavOpen] = useState(false)
  // console.log(`pathname: ${pathname}`)
  // console.log(`state: ${JSON.stringify(state)}`)
  // console.log(`Company: ${JSON.stringify(company)}`)
  // Same signature and semantics as before.
const [profileRetrieved, setProfileRetrieved] = useState(false) // new

// Company profile (your existing effect, with two changes marked)
useEffect(() => {
  if (!loggedIn) {
    setProfileChecked(false)
    setProfileRetrieved(false)
    return
  }
  if (company.onboarded) return
  // A member with a temporary password gets 403 on everything until they change it.
  if (passwordChangeRequired) return

  let cancelled = false

  ;(async () => {
    try {
      // 1. Ask the backend whether the company details were ever submitted.
      const { data: status } = await settingsApi.getOnboardingStatus()
      const companyDone =
        status?.steps?.find((s) => s.key === 'COMPANY')?.done ?? status?.completed

      // Not done: the profile is just the blank placeholder, so show onboarding.
      if (cancelled || !companyDone) return

      // 2. Done: load the real profile into the store and skip onboarding.
      const { data } = await settingsApi.RetrieveCompanyProfile()
      if (cancelled || !data) return
      console.log("Company profile:", data)
      updateCompany({
        ...data,
        name:data.legalName || '',
        onboarded: true,
      })
      setProfileRetrieved(true) // lets the factories effect run
    } catch {
      // Request failed: fall through to onboarding.
    } finally {
      if (!cancelled) setProfileChecked(true)
    }
  })()

  return () => { cancelled = true }
}, [loggedIn, passwordChangeRequired, company.onboarded, updateCompany])

// Factories: runs only after the company profile was retrieved
useEffect(() => {
  if (!loggedIn || !profileRetrieved) return

  let cancelled = false
  factoryApi.listFactories()
    .then(({ data }) => {
      if (cancelled) return
      overrideFactories((data || []).map(factoryApi.toStoreFactory))
    })
    .catch(() => {})

  return () => { cancelled = true }
}, [loggedIn, profileRetrieved, overrideFactories])
  const homeId = activeFactory ? 'f.home' : activeShowroom ? 'sh.home' : 'overview'
  const activeLocation = activeFactory || activeShowroom
  const navigate = useCallback((target) => {
  const id = target.id ?? homeId
  const inNav = !!navById[id]
  const base = id === homeId
    ? '/'
    : inNav
      ? `/${id}`
      : `/view/${encodeURIComponent(target.view ?? id)}`
  const suffix = id !== homeId && target.param != null
    ? `/${encodeURIComponent(String(target.param))}`
    : ''
  routerNavigate(base + suffix, {
    state: { params: toPlain(target.params) || {}, leaf: inNav ? null : toPlain(target) },
  })
  setNavOpen(false)
}, [routerNavigate, navById, homeId])

  // Leave the factory or showroom view: back to the whole company and its overview.
  const leaveLocation = useCallback(async () => {
    try {
      await exitLocation()
      // Lists loaded inside a factory only held that factory; reload the full set.
      const { data } = await factoryApi.listFactories()
      overrideFactories((data || []).map(factoryApi.toStoreFactory))
    } catch (error) {
      showToast('Could not switch back to the whole company', error.message, true)
    }
    routerNavigate('/', { state: { params: {}, leaf: null } })
  }, [exitLocation, showToast, routerNavigate, overrideFactories])

  // ── Auth gate (all hooks are above, so early returns are safe) ──
  if (!loggedIn) {
    if (pathname === '/signin') return <><SignIn onSwitch={() => routerNavigate('/signup')} /><Toast /></>
    if (pathname === '/signup') return <><SignUp onSwitch={() => routerNavigate('/signin')} /><Toast /></>
    return <Navigate to="/signin" replace />
  }

  if (pathname === '/signin' || pathname === '/signup') return <Navigate to="/" replace />
  // Admin-issued temporary password: the member must choose their own before anything else.
  if (passwordChangeRequired) return <><FirstPasswordChange /><Toast /></>
  // Before the onboarding gate:
  if (!company.onboarded && !profileChecked) return <Loader overlay label="Loading your company…" />

  // Existing line, unchanged:
  if (!company.onboarded) return <><Onboarding /><Toast /></>
  // Onboarding gate stays state-driven and keeps whatever URL the user is on.
  // if (!company.onboarded) return <><Onboarding /><Toast /></>

  // const route = resolveRoute(pathname, state)
   const route = resolveRoute(pathname, state, navById, homeId)
  if (!route) return <Navigate to="/" replace />
const { activeId, offNavLeaf, params, param } = route
  // const { activeId, offNavLeaf, params } = route
  const leaf = navById[activeId] || offNavLeaf
  const moduleLabel = leaf?.moduleId ? moduleById[leaf.moduleId]?.label : undefined
  const parentLabel = parentLabelById[activeId]
  const Screen = screens[leaf?.view]
  
  return (
    
    <NavProvider value={navigate}>
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, height: 'var(--topbar-h)', padding: '0 16px', borderBottom: '1px solid var(--border-default)', background: 'var(--surface-page)', flex: '0 0 auto' }}>
        <IconButton className="app-hamburger" icon="menu" label="Toggle menu" onClick={() => setNavOpen((v) => !v)} style={{ display: 'none' }} />
        <span style={{ display: 'grid', placeItems: 'center', width: 28, height: 28, borderRadius: 'var(--radius-md)', background: 'var(--brand)', color: '#fff', flex: '0 0 auto', font: 'var(--fw-bold) var(--text-2xs)/1 var(--font-mono)' }}>{initials(company.name)}</span>
        <span style={{ font: 'var(--fw-bold) var(--text-md)/1 var(--font-ui)', letterSpacing: 'var(--ls-tight)', color: 'var(--text-strong)', whiteSpace: 'nowrap' }}>{company.name || 'Company'}</span>
        {activeLocation && (
          <>
            <Icon name="chevron-right" size={14} color="var(--text-subtle)" />
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, font: 'var(--fw-bold) var(--text-md)/1 var(--font-ui)', color: 'var(--brand)', whiteSpace: 'nowrap' }}>
              <Icon name={activeFactory ? 'factory' : 'store'} size={15} /> {activeLocation.name}
            </span>
          </>
        )}
        <span style={{ width: 1, height: 18, background: 'var(--border-default)', flex: '0 0 auto' }} />
        <span style={{ font: 'var(--fw-semibold) var(--text-md)/1 var(--font-ui)', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{leaf?.label}</span>
      </div>

      <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
        <div className={`app-scrim ${navOpen ? 'open' : ''}`} onClick={() => setNavOpen(false)} />
        <Sidebar activeId={activeId} onNavigate={navigate} open={navOpen} onExitLocation={leaveLocation} />
        <main style={{ flex: 1, minWidth: 0, overflow: 'auto', background: 'var(--surface-sunken)' }}>
         {Screen
          ? <Screen
              key={`${activeId}:${param ?? ''}`}
              onNavigate={navigate} leaf={leaf} moduleLabel={moduleLabel} parentLabel={parentLabel}
              {...(leaf?.params || {})} {...params}
              routeParam={param}
            />
          : <Placeholder key={activeId} leaf={leaf} moduleLabel={moduleLabel} parentLabel={parentLabel} />}
        </main>
      </div>
      <Toast />
    </div>
    </NavProvider>
  )
}
