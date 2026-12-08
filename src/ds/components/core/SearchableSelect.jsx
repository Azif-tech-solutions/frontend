import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Input } from '../forms/Input.jsx'

const muted = { padding: 8, color: 'var(--text-muted)' }

export default function SearchableSelect({
  label,
  value,
  onChange,
  fetcher,
  getOptionLabel = (o) => o.name,
  getOptionValue = (o) => o.id,
  placeholder = 'Search…',
  width = 240,
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [options, setOptions] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [pos, setPos] = useState(null)
  const containerRef = useRef(null)
  const menuRef = useRef(null)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 300)
    return () => clearTimeout(t)
  }, [q])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setLoading(true)
    setError('')
    fetcher({ q: debounced })
      .then((items) => !cancelled && setOptions(items || []))
      .catch((e) => !cancelled && setError(e.message || 'Could not load options'))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [open, debounced, fetcher])

  // keep the floating menu under the field
  useLayoutEffect(() => {
    if (!open) {
      setPos(null)
      return
    }
    const update = () => {
      const r = containerRef.current.getBoundingClientRect()
      setPos({ top: r.bottom + 4, left: r.left, width: r.width })
    }
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function handleClick(e) {
      if (containerRef.current?.contains(e.target)) return
      if (menuRef.current?.contains(e.target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  return (
    <div ref={containerRef} style={{ position: 'relative', width }}>
      <div style={{ font: 'var(--type-caption)', color: 'var(--text-muted)', marginBottom: 6 }}>
        {label}
      </div>
      <div
        onClick={() => setOpen((v) => !v)}
        style={{
          minHeight: 'var(--field-h)',
          padding: '6px 12px',
          background: 'var(--surface-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-control)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          font: 'var(--type-body)',
          color: value ? 'var(--text-strong)' : 'var(--text-muted)',
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {value ? getOptionLabel(value) : placeholder}
        </span>
        {value && (
          <button
            type="button"
            aria-label="Clear"
            onClick={(e) => {
              e.stopPropagation()
              onChange(null)
            }}
            style={{
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              padding: 0,
              fontSize: 16,
              lineHeight: 1,
            }}
          >
            ×
          </button>
        )}
      </div>

      {open &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              width: pos.width,
              boxSizing: 'border-box',
              zIndex: 1000,
              background: 'var(--surface-card)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-control)',
              boxShadow: 'var(--shadow-md)',
              padding: 10,
            }}
          >
            <Input
              autoFocus
              placeholder="Search by name…"
              value={q}
              onChange={(e) => setQ(e?.target ? e.target.value : e)}
            />
            <div style={{ maxHeight: 260, overflowY: 'auto', marginTop: 8 }}>
              {loading && <div style={muted}>Searching…</div>}
              {!loading && error && <div style={{ ...muted, color: 'var(--danger)' }}>{error}</div>}
              {!loading && !error && options.length === 0 && (
                <div style={muted}>No results found.</div>
              )}
              {!loading &&
                options.map((o) => {
                  const oid = getOptionValue(o)
                  const active = value && getOptionValue(value) === oid
                  return (
                    <button
                      key={oid}
                      type="button"
                      onClick={() => {
                        onChange(o)
                        setOpen(false)
                        setQ('')
                      }}
                      style={{
                        display: 'block',
                        width: '100%',
                        textAlign: 'left',
                        padding: '8px 10px',
                        cursor: 'pointer',
                        borderRadius: 'var(--radius-sm)',
                        background: active ? 'var(--brand-subtle)' : 'transparent',
                        border: 'none',
                        font: 'var(--type-body)',
                        color: 'var(--text-strong)',
                      }}
                    >
                      {getOptionLabel(o)}
                      {o.code && (
                        <span
                          style={{
                            marginLeft: 8,
                            fontFamily: 'var(--font-mono)',
                            color: 'var(--text-muted)',
                            fontSize: 12,
                          }}
                        >
                          {o.code}
                        </span>
                      )}
                    </button>
                  )
                })}
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}