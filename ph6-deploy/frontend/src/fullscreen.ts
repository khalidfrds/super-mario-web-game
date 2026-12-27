// src/fullscreen.ts
// Full screen without the browser bar. iPhone browsers may not offer it to web pages:
// there the game has to be opened from the Home Screen (see manifest.webmanifest).

type LockableOrientation = ScreenOrientation & { lock?: (orientation: string) => Promise<void> }

export function canGoFullscreen(): boolean {
  return document.fullscreenEnabled === true
}

export function isFullscreen(): boolean {
  return document.fullscreenElement !== null && document.fullscreenElement !== undefined
}

// Opened from the Home Screen, so there is no browser bar already
export function isInstalledApp(): boolean {
  // The button's own full screen also matches display-mode: fullscreen, so rule it out first
  return !isFullscreen() && (
    window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

async function enter(): Promise<void> {
  try {
    // The whole page, not the canvas: the name field on the win screen lives outside the canvas
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    await (screen.orientation as LockableOrientation).lock?.('landscape')
  } catch {
    // Refused by the browser or no orientation lock (desktop) — keep playing as is
  }
}

// Browsers accept a touch as a user gesture only when the finger is lifted
function onRelease(action: () => void): void {
  window.addEventListener('pointerup', action, { once: true })
}

// The common app turns freely, but this game needs a wide screen
async function turnWide(): Promise<void> {
  try {
    await (screen.orientation as LockableOrientation).lock?.('landscape')
  } catch {
    // Some browsers turn the screen only for a page in its own full screen
    if (canGoFullscreen()) { await enter() }
  }
}

export function enterFullscreenOnRelease(): void {
  if (isInstalledApp()) { onRelease(() => { void turnWide() }); return }
  if (!canGoFullscreen() || isFullscreen()) { return }
  onRelease(() => { void enter() })
}

export function toggleFullscreenOnRelease(): void {
  onRelease(() => {
    if (isFullscreen()) {
      void document.exitFullscreen()
    } else {
      void enter()
    }
  })
}
