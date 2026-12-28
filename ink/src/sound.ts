import { save, store } from './save'

/** All sounds are made in the browser: no audio files to load. The music gets heavier with the fight. */
const TEMPO = 104
const STEP = 60 / TEMPO / 4
const RIFF = [40, 0, 0, 40, 0, 0, 43, 0, 45, 0, 0, 43, 0, 40, 0, 0, 40, 0, 0, 40, 0, 0, 46, 0, 45, 0, 43, 0, 38, 0, 39, 0]
const HOOK = [64, 0, 0, 67, 0, 0, 70, 69, 0, 0, 67, 0, 64, 0, 0, 0, 64, 0, 0, 67, 0, 0, 71, 74, 0, 0, 71, 0, 67, 0, 0, 0]
const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12)

class Sound {
  /** 0 calm, 1 fight, 2 boss */
  heat = 0
  private context: AudioContext | null = null
  private master!: GainNode
  private music!: GainNode
  private noise!: AudioBuffer
  private step = 0; private nextAt = 0; private playing = false

  /** Browsers allow sound only after a tap */
  unlock(): void {
    try {
      if (!this.context) {
        this.context = new AudioContext()
        const limiter = this.context.createDynamicsCompressor()
        this.master = this.context.createGain()
        this.master.gain.value = save.muted ? 0 : 0.8
        this.music = this.context.createGain()
        this.music.gain.value = 0.3
        this.music.connect(this.master)
        this.master.connect(limiter).connect(this.context.destination)
        this.noise = this.context.createBuffer(1, this.context.sampleRate / 2, this.context.sampleRate)
        const data = this.noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) { data[i] = Math.random() * 2 - 1 }
        setInterval(() => { this.schedule() }, 60)
      }
      if (this.context.state !== 'running') { void this.context.resume() }
    } catch { this.context = null }
  }

  toggle(): void {
    save.muted = !save.muted
    store()
    if (this.context) { this.master.gain.setTargetAtTime(save.muted ? 0 : 0.8, this.context.currentTime, 0.03) }
  }

  play(): void { this.playing = true }
  stop(): void { this.playing = false }
  /** Nothing sounds while the page is hidden */
  sleep(): void { void this.context?.suspend() }

  swing(): void { this.hiss(0.1, 0.18, 900, 3200) }
  strike(power: number): void {
    this.tone('sine', 190 - power * 30, 45, 0.12 + power * 0.06, 0.5 + power * 0.12)
    this.hiss(0.07 + power * 0.03, 0.4, 2600, 500)
    if (power >= 2) { this.tone('square', 120, 40, 0.22, 0.2) }
  }
  slam(): void { this.tone('sine', 130, 28, 0.7, 1); this.hiss(0.5, 0.6, 1800, 120); this.tone('sawtooth', 90, 30, 0.5, 0.25) }
  charge(): void { this.tone('sawtooth', 110, 880, 0.45, 0.14); this.hiss(0.45, 0.16, 500, 5000) }
  jump(): void { this.tone('triangle', 240, 520, 0.13, 0.22) }
  land(): void { this.hiss(0.05, 0.14, 500, 200) }
  dodge(): void { this.hiss(0.2, 0.28, 700, 4200) }
  perfect(): void { this.tone('sine', 1400, 420, 0.7, 0.24); this.tone('triangle', 1050, 2100, 0.25, 0.14) }
  warn(): void { this.tone('square', 780, 780, 0.06, 0.08); this.tone('square', 1040, 1040, 0.08, 0.08, 0.07) }
  hurt(): void { this.tone('sawtooth', 260, 70, 0.28, 0.24); this.hiss(0.16, 0.25, 1200, 200) }
  /** Ink struck back, a strike on paper, a dustbin */
  parry(): void { this.tone('square', 900, 1800, 0.09, 0.16); this.tone('triangle', 1500, 2400, 0.22, 0.2); this.hiss(0.09, 0.3, 5200, 2600) }
  block(): void { this.hiss(0.07, 0.35, 1500, 700); this.tone('triangle', 200, 130, 0.09, 0.3) }
  clang(): void { this.tone('square', 620, 260, 0.18, 0.14); this.tone('triangle', 940, 700, 0.35, 0.2); this.hiss(0.2, 0.4, 3600, 700) }
  splash(): void { this.hiss(0.22, 0.4, 900, 160); this.tone('sine', 320, 70, 0.2, 0.25) }
  /** A pencil on paper */
  scratch(): void { for (let i = 0; i < 5; i++) { this.hiss(0.09, 0.16, 3200 + (i % 2) * 1600, 4200 - (i % 2) * 1200, i * 0.11) } }
  tear(): void { this.hiss(0.4, 0.4, 5200, 900) }
  tap(): void { this.tone('triangle', 520, 660, 0.06, 0.16) }
  clear(): void { [64, 67, 71, 76].forEach((n, i) => { this.tone('triangle', hertz(n), hertz(n), 0.28, 0.24, i * 0.08) }) }
  over(): void { [64, 60, 57, 52].forEach((n, i) => { this.tone('triangle', hertz(n), hertz(n), 0.35, 0.24, i * 0.17) }) }

  private schedule(): void {
    const context = this.context
    if (!context || context.state !== 'running') { return }
    if (!this.playing) { this.nextAt = 0; this.step = 0; return }
    if (this.nextAt < context.currentTime) { this.nextAt = context.currentTime + 0.05 }
    while (this.nextAt < context.currentTime + 0.18) {
      this.beat(this.step, this.nextAt - context.currentTime)
      this.step = (this.step + 1) % 128
      this.nextAt += STEP
    }
  }

  private beat(step: number, at: number): void {
    const to = this.music
    const bass = RIFF[step % 32]
    if (bass) { this.tone('sawtooth', hertz(bass - 12), hertz(bass - 12), 0.2, 0.5, at, to, this.heat > 0 ? 700 : 320) }
    if (step % 16 === 0 || step % 16 === 10 || (this.heat > 1 && step % 8 === 4)) { this.tone('sine', 150, 42, 0.17, 0.95, at, to) }
    if (step % 16 === 8 || (this.heat > 1 && step % 32 === 30)) { this.hiss(0.15, 0.6, 1900, 900, at, to) }
    if (step % 2 === 0) { this.hiss(0.035, this.heat > 0 ? 0.24 : 0.12, 8500, 7500, at, to) }
    const hook = HOOK[step % 32]
    if (this.heat > 0 && step >= 64 && hook) { this.tone('square', hertz(hook), hertz(hook), 0.17, 0.16, at, to, 1700) }
    if (this.heat > 1 && bass) { this.tone('square', hertz(bass + 7), hertz(bass + 7), 0.13, 0.13, at, to, 1100) }
  }

  private tone(type: OscillatorType, from: number, to: number, length: number, volume: number, delay = 0, out?: AudioNode, cutoff = 0): void {
    const context = this.context
    if (!context || context.state !== 'running') { return }
    const at = context.currentTime + Math.max(0, delay)
    const wave = context.createOscillator()
    const gain = context.createGain()
    wave.type = type
    wave.frequency.setValueAtTime(from, at)
    wave.frequency.exponentialRampToValueAtTime(to, at + length)
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.linearRampToValueAtTime(volume, at + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
    let node: AudioNode = wave
    if (cutoff > 0) {
      const filter = context.createBiquadFilter()
      filter.frequency.value = cutoff
      node = wave.connect(filter)
    }
    node.connect(gain).connect(out ?? this.master)
    wave.start(at)
    wave.stop(at + length + 0.02)
  }

  private hiss(length: number, volume: number, from: number, to: number, delay = 0, out?: AudioNode): void {
    const context = this.context
    if (!context || context.state !== 'running') { return }
    const at = context.currentTime + Math.max(0, delay)
    const source = context.createBufferSource()
    const filter = context.createBiquadFilter()
    const gain = context.createGain()
    source.buffer = this.noise
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(from, at)
    filter.frequency.exponentialRampToValueAtTime(to, at + length)
    gain.gain.setValueAtTime(volume, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
    source.connect(filter).connect(gain).connect(out ?? this.master)
    source.start(at, Math.random() * 0.2, length)
  }
}

export const sound = new Sound()
document.addEventListener('visibilitychange', () => { if (document.hidden) { sound.sleep() } else { sound.unlock() } })
