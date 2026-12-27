/** The wallet and the outfits: old saves keep their lights, nothing is sold twice or on credit. */
const box = new Map<string, string>()
Object.assign(globalThis, { localStorage: { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v) } } })
const KEY = 'ninja-light-v1'
const { buy, canBuy, finishChapter, finishRun, load, save, wear } = await import('../src/save')
const { SKINS } = await import('../src/skins')

let failed = 0
const check = (name: string, ok: boolean): void => {
  if (!ok) { failed += 1 }
  console.log(ok ? 'ok  ' : 'FAIL', name)
}
const read = (data: unknown): ReturnType<typeof load> => { box.set(KEY, typeof data === 'string' ? data : JSON.stringify(data)); return load() }

const old = read({ lights: 700, runs: 9, ninja: 'red', best: { blue: 120, red: 430 } })
check('a save from before the shop: collected lights can be spent', old.wallet === 700 && old.lights === 700 && old.best.red === 430 && old.skins.length === 0)
check('an empty wallet stays empty', read({ lights: 700, wallet: 0 }).wallet === 0)
const odd = read({ wallet: -5, skins: ['forest', 'forest', 'nothing', 7], worn: { blue: 'gold', red: 'forest', shadow: 3 } })
check('strange data: only known and bought outfits stay', odd.wallet === 0 && odd.skins.join() === 'forest' && odd.worn.blue === undefined && odd.worn.red === 'forest')
check('broken data starts fresh', read('{oops').wallet === 0)

const [first, second] = SKINS
Object.assign(save, read({}))
check('no lights, no outfit', !buy(first) && !canBuy() && save.skins.length === 0)
finishRun(100, first.price)
check('a run fills the wallet', save.wallet === first.price && canBuy())
check('buying takes the price once', buy(first) && save.wallet === 0 && !buy(first) && save.skins.length === 1)
check('the city keeps its lights', save.lights === first.price)
wear('blue', second.id)
check('an outfit has to be bought first', save.worn.blue === undefined)
wear('blue', first.id)
check('purchases survive a reload', load().worn.blue === first.id && load().skins.join() === first.id && load().wallet === 0)
wear('blue', '')
check('an outfit can be taken off', load().worn.blue === undefined && load().skins.length === 1)
finishChapter(4, 50)
check('the finale fills the city, not the wallet', save.wallet === 50 && save.lights >= 3000)
if (failed > 0) { process.exit(1) }
export {}
