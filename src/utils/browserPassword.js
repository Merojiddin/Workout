/** Let the browser offer to save or update a verified account's password. */
export async function offerToSavePassword(email, password) {
  if (!email || !password) return

  try {
    if (!window.PasswordCredential || !navigator.credentials?.store) return
    const credential = new window.PasswordCredential({ id: email, password })
    await navigator.credentials.store(credential)
  } catch {
    // The browser or the user can decline. Authentication has already succeeded.
  }
}
