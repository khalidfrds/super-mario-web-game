// src/hub.ts
// Way back to the menu with all games. Only the common site has it (see app/build.mjs)

const HUB = import.meta.env.VITE_HUB

export function hasHub(): boolean {
  return Boolean(HUB)
}

export function goToHub(): void {
  const address = new URL(HUB ?? './', location.href).href
  if (document.referrer === address && history.length > 1) {
    history.back()
  } else {
    location.replace(address)
  }
}
