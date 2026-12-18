// Save a file the API returned (PDF, ZIP…). Endpoints that need the auth header
// can't be plain links, so the blob is fetched first and saved from memory.
export function saveBlob(blob, filename, type) {
  const file = type ? new Blob([blob], { type }) : blob
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
