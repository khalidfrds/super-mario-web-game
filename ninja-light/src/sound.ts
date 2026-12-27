import { save, store } from './save'

/** All sounds are made in the browser: no audio files to load. The music gains layers as the city lights up. */

const TEMPO = 122
const STEP = 60 / TEMPO / 4
/** Am, F, C, G */
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
const TUNE = [76, 0, 0, 74, 72, 0, 74, 0, 69, 0, 0, 72, 0, 0, 0, 0, 77, 0, 0, 76, 74, 0, 72, 0, 74, 0, 79, 0, 74, 0, 71, 0]
const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12)

class Sound {
  /** 0 to 1: how much of the city shines */
  glow = 0
  private context: AudioContext | null = null
  private master!: GainNode
  private music!: GainNode
  private noise!: AudioBuffer
  private step = 0; private nextAt = 0; private playing = false; private chain = 0; private chainAt = 0

  /** Browsers allow sound only after a tap */
  unlock(): void {
    try {
      if (!this.context) {
        this.context = new AudioContext()
        const limiter = this.context.createDynamicsCompressor()
        this.master = this.context.createGain()
        this.master.gain.value = save.muted ? 0 : 0.8
        this.music = this.context.createGain()
        this.music.gain.value = 0.32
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

  jump(): void { this.tone('square', 260, 520, 0.13, 0.12) }
  double(): void { this.tone('square', 380, 860, 0.15, 0.12) }
  dash(): void { this.hiss(0.24, 0.3, 700, 4200); this.tone('sawtooth', 160, 420, 0.2, 0.08) }
  land(): void { this.hiss(0.06, 0.12, 500, 200) }
  hit(): void { this.tone('sawtooth', 240, 60, 0.32, 0.25); this.hiss(0.2, 0.25, 1200, 200) }
  fall(): void { this.tone('triangle', 520, 90, 0.5, 0.3) }
  throw(): void { this.hiss(0.16, 0.25, 2600, 6500) }
  clang(): void { this.tone('square', 1250, 620, 0.12, 0.13); this.tone('triangle', 1900, 1500, 0.25, 0.14); this.hiss(0.12, 0.2, 5000, 1500) }
  alert(): void { this.tone('square', 620, 620, 0.07, 0.1); this.tone('square', 880, 880, 0.1, 0.1, 0.08) }
  /** Lights in a row climb a scale */
  light(): void {
    const now = this.context?.currentTime ?? 0
    this.chain = now - this.chainAt < 0.6 ? Math.min(this.chain + 1, 11) : 0
    this.chainAt = now
    const note = 76 + [0, 2, 4, 7, 9][this.chain % 5] + 12 * Math.floor(this.chain / 5)
    this.tone('sine', hertz(note), hertz(note), 0.2, 0.16)
  }
  record(): void { [72, 76, 79, 84].forEach((n, i) => { this.tone('triangle', hertz(n), hertz(n), 0.3, 0.22, i * 0.11) }) }
  over(): void { [69, 65, 60, 57].forEach((n, i) => { this.tone('triangle', hertz(n), hertz(n), 0.35, 0.2, i * 0.16) }) }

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
    const chord = CHORDS[Math.floor(step / 16) % 4]
    const to = this.music
    if (step % 2 === 0) {
      const root = hertz(chord[0] - 24 + (step % 8 === 6 ? 12 : 0))
      this.tone('sawtooth', root, root, 0.2, 0.34, at, to, 420)
    }
    if (step % 8 === 0) { this.tone('sine', 140, 42, 0.18, 0.9, at, to) }
    if (this.glow > 0.12 && step % 4 === 2) { this.hiss(0.05, 0.22, 8000, 7000, at, to) }
    if (this.glow > 0.12 && step % 16 === 8) { this.hiss(0.16, 0.5, 1800, 900, at, to) }
    if (this.glow > 0.3) {
      const note = hertz(chord[step % 3] + 12)
      this.tone('square', note, note, 0.11, 0.12, at, to, 1400 + this.glow * 1600)
    }
    const tune = TUNE[step % 32]
    if (this.glow > 0.55 && step >= 64 && tune) { this.tone('triangle', hertz(tune), hertz(tune), 0.3, 0.4, at, to) }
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
