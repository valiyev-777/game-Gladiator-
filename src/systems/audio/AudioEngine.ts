type SfxName =
  | 'swing'
  | 'hit'
  | 'block'
  | 'dodge'
  | 'bow'
  | 'hurt'
  | 'death'
  | 'footstep'
  | 'ui'

class AudioEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private unlocked = false

  private ensure() {
    if (this.ctx) return
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    this.ctx = new Ctx()
    this.master = this.ctx.createGain()
    this.master.gain.value = 0.35
    this.master.connect(this.ctx.destination)
  }

  unlock() {
    this.ensure()
    if (!this.ctx || this.unlocked) return
    void this.ctx.resume()
    this.unlocked = true
  }

  play(name: SfxName) {
    this.ensure()
    if (!this.ctx || !this.master) return
    if (this.ctx.state === 'suspended') void this.ctx.resume()

    const t = this.ctx.currentTime
    switch (name) {
      case 'swing':
        this.noiseBurst(t, 0.08, 420, 0.2)
        this.tone(t, 180, 0.12, 'sawtooth', 0.08)
        break
      case 'hit':
        this.tone(t, 90, 0.1, 'square', 0.18)
        this.noiseBurst(t, 0.12, 200, 0.25)
        break
      case 'block':
        this.tone(t, 240, 0.08, 'triangle', 0.16)
        this.tone(t + 0.02, 160, 0.1, 'square', 0.1)
        break
      case 'dodge':
        this.tone(t, 320, 0.15, 'sine', 0.1)
        this.noiseBurst(t, 0.1, 600, 0.12)
        break
      case 'bow':
        this.tone(t, 520, 0.05, 'triangle', 0.08)
        this.tone(t + 0.04, 220, 0.12, 'sawtooth', 0.07)
        break
      case 'hurt':
        this.tone(t, 140, 0.15, 'sawtooth', 0.14)
        break
      case 'death':
        this.tone(t, 110, 0.35, 'sawtooth', 0.2)
        this.tone(t + 0.1, 70, 0.4, 'sine', 0.15)
        break
      case 'footstep':
        this.noiseBurst(t, 0.04, 120, 0.08)
        break
      case 'ui':
        this.tone(t, 660, 0.05, 'sine', 0.05)
        break
    }
  }

  private tone(
    start: number,
    freq: number,
    dur: number,
    type: OscillatorType,
    gain: number,
  ) {
    if (!this.ctx || !this.master) return
    const osc = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, start)
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.5), start + dur)
    g.gain.setValueAtTime(gain, start)
    g.gain.exponentialRampToValueAtTime(0.001, start + dur)
    osc.connect(g)
    g.connect(this.master)
    osc.start(start)
    osc.stop(start + dur + 0.02)
  }

  private noiseBurst(start: number, dur: number, cutoff: number, gain: number) {
    if (!this.ctx || !this.master) return
    const frames = Math.floor(this.ctx.sampleRate * dur)
    const buffer = this.ctx.createBuffer(1, frames, this.ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1

    const src = this.ctx.createBufferSource()
    src.buffer = buffer
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = cutoff
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(gain, start)
    g.gain.exponentialRampToValueAtTime(0.001, start + dur)
    src.connect(filter)
    filter.connect(g)
    g.connect(this.master)
    src.start(start)
  }
}

export const audio = new AudioEngine()
