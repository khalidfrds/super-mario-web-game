import qrcode from 'qrcode-generator'
import games from '../games.json'

/** Chrome's offer to install the page; the types of the browser do not know it */
interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

const find = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T
const home = new URL('./', location.href).href
const agent = navigator.userAgent
const apple = /iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)
const phone = apple || /Android/.test(agent)
const installed = window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

// ---- The games

find('games').append(...games.map((game) => {
  const card = document.createElement('a')
  card.className = 'game'
  card.href = `./${game.id}/`
  card.style.setProperty('--color', game.color)
  const image = new Image(640, 360)
  image.src = `./covers/${game.id}.webp`
  image.alt = ''
  const words = document.createElement('div')
  const title = document.createElement('b')
  title.textContent = game.title
  const text = document.createElement('span')
  text.textContent = game.text
  words.append(title, text)
  card.append(image, words)
  return card
}))

// ---- Installing

const install = find<HTMLButtonElement>('install')
let offer: InstallEvent | null = null
install.hidden = installed
if (!phone) { install.textContent = 'Установить' }

window.addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); offer = event as InstallEvent })
window.addEventListener('appinstalled', () => { install.hidden = true; say('Готово! Иконка появится на главном экране.') })

install.addEventListener('click', () => {
  if (offer) {
    const now = offer
    // The browser lets each offer be used once
    offer = null
    void now.prompt()
    return
  }
  const steps = apple
    ? ['Открой эту страницу в Safari.', 'Нажми «Поделиться»: квадрат со стрелкой вверх.', 'Выбери «На экран „Домой“».']
    : phone
      ? ['Открой эту страницу в Chrome. Если она открылась внутри другого приложения, нажми ⋮ и «Открыть в Chrome».', 'Нажми ⋮ в углу Chrome.', 'Выбери «Установить приложение» или «Добавить на главный экран».']
      : ['Открой эту страницу в Chrome или Edge.', 'Нажми значок установки в конце адресной строки.']
  find('steps').replaceChildren(...steps.map((text) => {
    const step = document.createElement('li')
    step.textContent = text
    return step
  }))
  find<HTMLDialogElement>('how').showModal()
})

// ---- Sharing

find('share').addEventListener('click', () => {
  const code = qrcode(0, 'M')
  code.addData(home)
  code.make()
  find('code').innerHTML = code.createSvgTag({ cellSize: 4, margin: 0, scalable: true })
  find('link').textContent = home
  find<HTMLDialogElement>('friends').showModal()
})
find('send').hidden = typeof navigator.share !== 'function'
find('send').addEventListener('click', () => {
  navigator.share({ title: 'Наши игры', text: 'Сыграй в наши игры!', url: home }).catch(() => { /* Closed without sending */ })
})
find('copy').addEventListener('click', () => {
  const button = find('copy')
  navigator.clipboard.writeText(home).then(() => { button.textContent = 'Скопировано' }, () => { button.textContent = 'Выдели ссылку пальцем' })
  setTimeout(() => { button.textContent = 'Скопировать' }, 2000)
})

// ---- Playing without the internet, and new versions

function say(text: string): void { find('state').textContent = text }

async function keep(): Promise<void> {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) { return }
  const before = navigator.serviceWorker.controller !== null
  // A new version comes in only here, never in the middle of a game
  let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!before || reloading || document.querySelector('dialog[open]')) { return }
    reloading = true
    location.reload()
  })
  const registration = await navigator.serviceWorker.register('./sw.js')
  const refresh = (worker: ServiceWorker | null): void => {
    if (!worker || !registration.active) { return }
    if (worker.state === 'installed') { worker.postMessage('update') } else {
      worker.addEventListener('statechange', () => { if (worker.state === 'installed') { worker.postMessage('update') } })
    }
  }
  refresh(registration.waiting)
  refresh(registration.installing)
  registration.addEventListener('updatefound', () => { refresh(registration.installing) })
  // Back from a game or from another app: look for new games
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { registration.update().catch(() => { /* No internet */ }) } })
  if (!registration.active) { say('Сохраняю игры на устройство…') }
  await navigator.serviceWorker.ready
  say('Игры сохранены и работают без интернета')
}
keep().catch(() => { say('') })
