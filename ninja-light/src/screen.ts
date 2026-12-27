/** The whole screen without the browser bar, and the way back to the menu with all games. */

const canFill = (): boolean => document.fullscreenEnabled === true
export const isFull = (): boolean => Boolean(document.fullscreenElement)
/** Opened from the icon on the phone: there is no browser bar already */
const installed = (): boolean => !isFull() && (
  window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true)

/** The button makes sense */
export const offersFull = (): boolean => canFill() && !installed()

/** Whoever left the full screen is not pulled back into it */
let declined = false
document.addEventListener('fullscreenchange', () => { if (!isFull()) { declined = true } })

function fill(): void {
  document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => { /* Refused: play as is */ })
}

export function toggleFull(): void {
  if (isFull()) { void document.exitFullscreen() } else { declined = false; fill() }
}

/** A run on a phone starts in full screen. Call it from a tap. */
export function fillForRun(): void {
  if (offersFull() && !isFull() && !declined && window.matchMedia('(pointer: coarse)').matches) { fill() }
}

/** The menu with all games. Only the common site has it, see app/build.mjs */
const hub = import.meta.env.VITE_HUB as string | undefined
export const hasHub = Boolean(hub)
export function toHub(): void {
  const address = new URL(hub ?? './', location.href).href
  if (document.referrer === address && history.length > 1) { history.back() } else { location.replace(address) }
}
