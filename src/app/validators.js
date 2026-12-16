// Shared field validators. Each returns an error message, or undefined when the value is valid.

/** TIN: required, more than 6 characters, letters/digits/hyphens only (backend pattern [A-Za-z0-9-]{6,30}). */
export function validateTin(value) {
  const v = (value || '').trim()
  if (!v) return 'TIN is required'
  if (!/^[A-Za-z0-9-]+$/.test(v)) return 'TIN may only contain letters, numbers and hyphens'
  if (v.length <= 6) return 'TIN must be more than 6 characters'
  if (v.length > 30) return 'TIN must be at most 30 characters'
  return undefined
}

/** Website: optional, but when given it must start with https:// and look like a URL. */
export function validateWebsite(value) {
  const v = (value || '').trim()
  if (!v) return undefined
  if (!/^https:\/\//i.test(v)) return 'Website must start with https://'
  if (!/^https:\/\/[^\s/]+\.[^\s]+$/i.test(v)) return 'Enter a valid website, e.g. https://company.com'
  if (v.length > 200) return 'Website must be at most 200 characters'
  return undefined
}

/** Email: required by default, must look like name@domain.tld. */
export function validateEmail(value, { required = true, label = 'Email' } = {}) {
  const v = (value || '').trim()
  if (!v) return required ? `${label} is required` : undefined
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Enter a valid email address'
  return undefined
}
