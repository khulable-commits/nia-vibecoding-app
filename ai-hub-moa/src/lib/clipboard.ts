// Embedded previews and some mobile browsers do not expose the async clipboard API.
export async function writeClipboard(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
      return true
    }
  } catch { /* Try selection-based copying before offering manual copy. */ }

  const previous = document.activeElement
  const field = document.createElement('textarea')
  field.readOnly = true
  field.tabIndex = -1
  field.value = value
  field.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;font-size:16px;'
  try {
    document.body.appendChild(field)
    field.focus({ preventScroll: true })
    field.select()
    field.setSelectionRange(0, value.length)
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    field.remove()
    if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
  }
}
