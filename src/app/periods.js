// Quick date ranges for reports: today, this month, this year.
// Dates are local YYYY-MM-DD (toISOString would shift the day ahead of UTC).

const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function periodRange(key, now = new Date()) {
  const to = ymd(now)
  if (key === 'day') return { from: to, to }
  if (key === 'month') return { from: ymd(new Date(now.getFullYear(), now.getMonth(), 1)), to }
  if (key === 'year') return { from: ymd(new Date(now.getFullYear(), 0, 1)), to }
  return null
}

export const PERIOD_OPTIONS = [
  { value: 'day', label: 'Today' },
  { value: 'month', label: 'This month' },
  { value: 'year', label: 'This year' },
]

/** Which preset (if any) the current from/to matches, so the control can show it as selected. */
export function matchPeriod(from, to) {
  for (const o of PERIOD_OPTIONS) {
    const r = periodRange(o.value)
    if (r.from === from && r.to === to) return o.value
  }
  return ''
}
