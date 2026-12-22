// The password typed on the sign-in page when the backend says it is a temporary
// one (PASSWORD_CHANGE_REQUIRED). Kept in memory only — never in storage — so the
// member doesn't have to type it twice on the "Set a new password" screen.
let temporaryPassword = ''

export function rememberTemporaryPassword(pw) {
  temporaryPassword = pw || ''
}

export function recallTemporaryPassword() {
  return temporaryPassword
}
