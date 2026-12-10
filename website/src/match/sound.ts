// Match sound, synthesized with Web Audio (docs/MATCH_VIEW.md 5): a crowd bed
// that follows attack danger, reactions, whistles and ball strikes. No audio
// files, so nothing to license. Starts only after a user gesture.

import { watch, type WatchStopHandle } from 'vue'
import { gainOf, levels } from '../lib/soundLevels'

export class MatchSound {
  private ctx: AudioContext | null = null
  private crowd: GainNode | null = null
  // The crowd goes down while the commentator talks, and back after [MATCH_VIEW 5, Sprint 35].
  private duckGain: GainNode | null = null
  private chanting = 0
  private master: GainNode | null = null
  private stopLevel: WatchStopHandle | null = null
  muted = false

  start() {
    if (this.ctx) return
    const ctx = new AudioContext()
    this.ctx = ctx
    this.master = ctx.createGain()
    // [Sprint 63 G13] At the stadium's level (lib/soundLevels.ts), followed as it moves.
    this.master.gain.value = 0.6 * gainOf('stadium')
    this.stopLevel = watch(
      () => levels.stadium,
      (v) => {
        if (this.master) this.master.gain.value = (0.6 * v) / 100
      },
    )
    this.master.connect(ctx.destination)

    // Crowd bed: brown noise through a band-pass filter.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < data.length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
      data[i] = last * 3.5
    }
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.loop = true
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 700
    band.Q.value = 0.6
    this.crowd = ctx.createGain()
    this.crowd.gain.value = 0.25
    this.duckGain = ctx.createGain()
    src.connect(band).connect(this.crowd).connect(this.duckGain).connect(this.master)
    src.start()
    // [Sprint 27 S1] A second layer of voices far away: white noise in the band of a crowd's chatter, swelling
    // slowly as stands do. (The recorded crowd of X41 was cut from an Arabic commentator's match and let his words
    // through; the owner asked for no Arabic voice in the match, so the stands are made here again, all of them.)
    const hiss = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const h = hiss.getChannelData(0)
    for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1
    const chatter = ctx.createBufferSource()
    chatter.buffer = hiss
    chatter.loop = true
    const voices = ctx.createBiquadFilter()
    voices.type = 'bandpass'
    voices.frequency.value = 1150
    voices.Q.value = 0.9
    const swell = ctx.createGain()
    swell.gain.value = 0.05
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.13
    const depth = ctx.createGain()
    depth.gain.value = 0.025
    lfo.connect(depth).connect(swell.gain)
    chatter.connect(voices).connect(swell).connect(this.crowd)
    chatter.start()
    lfo.start()
  }

  /** The commentator starts or stops talking: the crowd steps back under his voice. */
  duck(talking: boolean) {
    if (!this.duckGain || !this.ctx) return
    this.duckGain.gain.setTargetAtTime(talking ? 0.45 : 1, this.ctx.currentTime, talking ? 0.08 : 0.5)
  }

  /**
   * A chant from the stands: hands clapping a 3-and-2 rhythm, a few bars long. Made
   * here like the rest of the crowd, so there is nothing to license. Ducked with the crowd under the commentator.
   */
  chant(after = 0, bars = 3) {
    if (!this.ctx || !this.duckGain || this.chanting > this.ctx.currentTime + after) return
    const ctx = this.ctx
    const beat = 0.32
    const start = ctx.currentTime + 0.05 + after
    const length = bars * 8 * beat
    this.chanting = start + length
    // [UP18] No music in a match (the owner's spec, 12): the stands clap, nothing hums a tune under the game.
    // The hands: noise bursts on the 3-and-2 rhythm of every bar.
    const noise = ctx.createBuffer(1, ctx.sampleRate * 0.08, ctx.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
    for (let b = 0; b < bars; b++) {
      for (const step of [0, 2, 4, 5, 6]) {
        const t = start + (b * 8 + step) * beat
        const src = ctx.createBufferSource()
        src.buffer = noise
        const band = ctx.createBiquadFilter()
        band.type = 'bandpass'
        band.frequency.value = 1600
        const g = ctx.createGain()
        g.gain.value = 0.35
        src.connect(band).connect(g).connect(this.duckGain)
        src.start(t)
      }
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(muted ? 0 : 0.6, this.ctx.currentTime, 0.1)
  }

  /** Crowd level follows how dangerous the moment is (0..5). */
  danger(level: number) {
    this.level = Math.min(5, Math.abs(level))
    this.crowdLevel()
  }

  /** [Sprint 31 D4] And how close the ball is to a goal (0 in midfield, 1 on the goal line): the stand rises with it. */
  near(closeness: number) {
    this.closeness = Math.max(0, Math.min(1, closeness))
    this.crowdLevel()
  }

  private level = 0
  private closeness = 0
  // A roar or a groan holds the crowd until it has died down.
  private holdUntil = 0
  private crowdLevel() {
    if (!this.crowd || !this.ctx || this.ctx.currentTime < this.holdUntil) return
    this.crowd.gain.setTargetAtTime(0.18 + Math.max(this.level * 0.08, this.closeness * this.closeness * 0.34), this.ctx.currentTime, 0.4)
  }

  roar(seconds = 2.5) {
    if (!this.crowd || !this.ctx) return
    const t = this.ctx.currentTime
    this.crowd.gain.cancelScheduledValues(t)
    this.crowd.gain.setTargetAtTime(1.1, t, 0.05)
    this.crowd.gain.setTargetAtTime(0.3, t + seconds, 0.8)
    this.holdUntil = t + seconds + 1.6
  }

  groan() {
    if (!this.crowd || !this.ctx) return
    const t = this.ctx.currentTime
    this.crowd.gain.setTargetAtTime(0.7, t, 0.05)
    this.crowd.gain.setTargetAtTime(0.25, t + 0.8, 0.5)
    this.holdUntil = t + 1.8
  }

  whistle(blasts = 1) {
    if (!this.ctx || !this.master) return
    for (let i = 0; i < blasts; i++) {
      const t = this.ctx.currentTime + i * 0.45
      const osc = this.ctx.createOscillator()
      const lfo = this.ctx.createOscillator()
      const lfoGain = this.ctx.createGain()
      const gain = this.ctx.createGain()
      osc.frequency.value = 2800
      lfo.frequency.value = 28
      lfoGain.gain.value = 120
      lfo.connect(lfoGain).connect(osc.frequency)
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(0.12, t + 0.02)
      gain.gain.setValueAtTime(0.12, t + (blasts > 1 && i === blasts - 1 ? 0.7 : 0.3))
      gain.gain.linearRampToValueAtTime(0, t + (blasts > 1 && i === blasts - 1 ? 0.8 : 0.35))
      osc.connect(gain).connect(this.master)
      osc.start(t)
      lfo.start(t)
      osc.stop(t + 0.9)
      lfo.stop(t + 0.9)
    }
  }

  kick(strong = false) {
    if (!this.ctx || !this.master) return
    const t = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.frequency.setValueAtTime(strong ? 160 : 220, t)
    osc.frequency.exponentialRampToValueAtTime(50, t + 0.12)
    gain.gain.setValueAtTime(strong ? 0.5 : 0.25, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15)
    osc.connect(gain).connect(this.master)
    osc.start(t)
    osc.stop(t + 0.2)
  }

  /** [Sprint 32 A2] A touch of the ball on the live pitch: a pass or a header, softer than a strike. */
  touch(head = false) {
    if (!this.ctx || !this.master) return
    const t = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.frequency.setValueAtTime(head ? 300 : 240, t)
    osc.frequency.exponentialRampToValueAtTime(head ? 120 : 70, t + 0.08)
    gain.gain.setValueAtTime(head ? 0.1 : 0.14, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1)
    osc.connect(gain).connect(this.master)
    osc.start(t)
    osc.stop(t + 0.12)
  }

  /** [Sprint 32 A2] The ball in the net: a short swish of the netting. */
  net() {
    if (!this.ctx || !this.master) return
    const t = this.ctx.currentTime,
      n = Math.floor(this.ctx.sampleRate * 0.35)
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate),
      d = buf.getChannelData(0)
    // A fixed pattern, not Math.random: the same swish every time.
    let r = 7
    for (let i = 0; i < n; i++) {
      r = (r * 1103515245 + 12345) & 0x7fffffff
      d[i] = (r / 0x3fffffff - 1) * (1 - i / n)
    }
    const src = this.ctx.createBufferSource(),
      band = this.ctx.createBiquadFilter(),
      gain = this.ctx.createGain()
    src.buffer = buf
    band.type = 'bandpass'
    band.frequency.value = 2400
    band.Q.value = 0.8
    gain.gain.setValueAtTime(0.35, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35)
    src.connect(band).connect(gain).connect(this.master)
    src.start(t)
  }

  /** A heartbeat before a penalty: two low thumps. */
  heart() {
    if (!this.ctx || !this.master) return
    for (const [d, g] of [
      [0, 0.55],
      [0.18, 0.4],
    ]) {
      const t = this.ctx.currentTime + d
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.frequency.setValueAtTime(70, t)
      osc.frequency.exponentialRampToValueAtTime(40, t + 0.16)
      gain.gain.setValueAtTime(g, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2)
      osc.connect(gain).connect(this.master)
      osc.start(t)
      osc.stop(t + 0.25)
    }
  }

  // [Sprint 89 E5] The last ten minutes of a close match: a slow heartbeat under the crowd, until the tension ends.
  private beat: ReturnType<typeof setInterval> | null = null
  tension(on: boolean) {
    if (on === !!this.beat) return
    if (this.beat) clearInterval(this.beat)
    this.beat = null
    if (on && this.ctx) this.beat = setInterval(() => !this.muted && this.thump(0.22), 1050)
  }

  /** One soft beat of the tension's heart. */
  private thump(level: number) {
    if (!this.ctx || !this.master) return
    const t = this.ctx.currentTime
    for (const [d, g] of [
      [0, level],
      [0.2, level * 0.7],
    ]) {
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.frequency.setValueAtTime(62, t + d)
      osc.frequency.exponentialRampToValueAtTime(38, t + d + 0.16)
      gain.gain.setValueAtTime(g, t + d)
      gain.gain.exponentialRampToValueAtTime(0.001, t + d + 0.2)
      osc.connect(gain).connect(this.master)
      osc.start(t + d)
      osc.stop(t + d + 0.25)
    }
  }

  /** [Sprint 89 E5] The stands rise as a move breaks towards goal: the crowd swells over a second and a half. */
  swell(seconds = 1.5) {
    if (!this.crowd || !this.ctx) return
    const t = this.ctx.currentTime
    this.holdUntil = t + seconds + 0.4
    this.crowd.gain.cancelScheduledValues(t)
    this.crowd.gain.setValueAtTime(this.crowd.gain.value, t)
    this.crowd.gain.linearRampToValueAtTime(0.62, t + seconds)
    this.crowd.gain.setTargetAtTime(0.3, t + seconds, 0.5)
  }

  /** [Sprint 89 E5] The whole stadium's «ooh» when it is stopped at the last moment: a voice of noise rising, then falling. */
  gasp() {
    if (!this.ctx || !this.master) return
    const ctx = this.ctx,
      t = ctx.currentTime,
      len = 1.3
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate),
      d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource(),
      band = ctx.createBiquadFilter(),
      gain = ctx.createGain()
    src.buffer = buf
    band.type = 'bandpass'
    band.Q.value = 3
    band.frequency.setValueAtTime(380, t)
    band.frequency.linearRampToValueAtTime(820, t + 0.35)
    band.frequency.linearRampToValueAtTime(420, t + len)
    gain.gain.setValueAtTime(0.001, t)
    gain.gain.linearRampToValueAtTime(0.5, t + 0.25)
    gain.gain.exponentialRampToValueAtTime(0.001, t + len)
    src.connect(band).connect(gain).connect(this.master)
    src.start(t)
    src.stop(t + len)
  }

  /** The ball hits the post: a short metallic ring. */
  post() {
    if (!this.ctx || !this.master) return
    const t = this.ctx.currentTime
    for (const f of [1180, 1730, 2650]) {
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.frequency.value = f
      gain.gain.setValueAtTime(0.08, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6)
      osc.connect(gain).connect(this.master)
      osc.start(t)
      osc.stop(t + 0.65)
    }
  }

  /** A friend's reaction arrives: a soft pop. */
  pop() {
    if (!this.ctx || !this.master) return
    const t = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.frequency.setValueAtTime(520, t)
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.08)
    gain.gain.setValueAtTime(0.12, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14)
    osc.connect(gain).connect(this.master)
    osc.start(t)
    osc.stop(t + 0.16)
  }

  stop() {
    this.tension(false)
    this.stopLevel?.()
    this.stopLevel = null
    this.ctx?.close()
    this.ctx = null
  }
}
