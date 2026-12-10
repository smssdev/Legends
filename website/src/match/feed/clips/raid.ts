// [Sprint 89 E2] The raid scene (art.ts's SCENES.raid): a dangerous attack stopped before its shot, the owner's (2026-12-10:
// more scenes, more excitement). A red flash and speed lines as the move breaks forward, a pass into the runner racing
// at the box (on a counter from deep, the whole pitch), and how it ends, the server's (e.how, from its players): a
// sliding tackle (clear), a pass cut out (intercept), a hoof into the night sky from the box (clear), or the keeper
// racing out to smother it at his feet (keeper). Drawing only: the engine's attack is what it was.
import { t as tr } from '../../../lib/i18n'
import { boom, burst, danger, dust, shakeIt } from '../effects'
import { ball, dive, keeper, player, put, ready, title } from '../figures'
import { K, type SceneData, bez, ease, el, lerp, other, rnd, sa, seg } from '../kit'
import { LINE, cam, goalFrame, persp, ref, stage } from '../stage'

export function raid(e: SceneData) {
  const KT = 2.6,
    R = rnd(e.v ?? Number(e.no ?? 9) * 431),
    svg = stage(e.side),
    w = svg.world,
    atk = K(e.side).kit,
    dfk = K(other(e.side)).kit,
    how = e.how && ['tackle', 'intercept', 'clear', 'keeper'].includes(e.how) ? e.how : 'tackle',
    counter = !!e.counter
  goalFrame(svg)
  const lane = e.lane && ['left', 'center', 'right'].includes(e.lane) ? e.lane : ['left', 'center', 'right'][Math.floor(R() * 3)]
  const lx = ({ left: 236, center: 320, right: 404 } as Record<string, number>)[lane] + (R() - 0.5) * 24,
    side = lx < 320 ? -1 : 1
  // Where the runner gets to by the key moment, and where he started (a counter: from his own half, deep).
  const end: [number, number] = how === 'keeper' ? [lerp(lx, 320, 0.5), 214] : how === 'clear' ? [lx, 232] : [lx, 250]
  const from: [number, number] = [Math.max(90, Math.min(550, lx + side * (counter ? 160 : 90))), counter ? 330 : 312]
  const passFrom: [number, number] = [Math.max(90, Math.min(550, lx - side * 150)), counter ? 300 : 284]

  const kp = keeper(svg, other(e.side), Math.floor(R() * 40))
  const passer = player(w, atk, e.passNo || 8, 1, { look: Math.floor(R() * 40) })
  const back = player(w, dfk, '', 1, { look: Math.floor(R() * 40) })
  const df = player(w, dfk, e.defNo ?? '', 1, { look: Math.floor(R() * 40) })
  const sh = player(w, atk, e.no, 1, { look: Math.floor(R() * 40) })
  const b = ball(svg)
  const dg = danger(svg),
    puff = dust(svg, w, 9),
    ring = burst(svg, w, '#FFFFFF', 10),
    thud = boom(
      svg,
      w,
      how === 'clear' ? 'BOOT!' : how === 'keeper' ? 'MINE!' : how === 'intercept' ? 'NOPE!' : 'CRUNCH!',
      '#FFD400',
      '#B91C1C',
    )
  // The attack's colour behind the runner, the sky light where the hoof goes.
  const glow = el('circle', { r: 26, fill: atk, opacity: 0, filter: ref(svg, 'glow') }, w)
  const head = title(svg, counter ? tr('هجمة مرتدة!') : tr('هجمة خطيرة!'), '#FF8A8A')
  const tail = title(
    svg,
    how === 'keeper' ? tr('الحارس يتدخل!') : how === 'clear' ? tr('إبعاد!') : how === 'intercept' ? tr('قطع الكرة!') : tr('تدخل حاسم!'),
    '#7FB4FF',
  )

  return {
    dur: 4.4,
    svg,
    update(t: number) {
      // The camera rides with the move, closing in as it reaches the box.
      const run = ease(seg(t, 0.5, KT))
      const rx = lerp(from[0], end[0], run),
        ry = lerp(from[1], end[1], run)
      cam(svg, lerp(1.0, 1.22, seg(t, 0.4, KT)), 320, 190, (320 - rx) * 0.15 * seg(t, 0.4, KT), 0)
      dg(t, { tS: KT - 0.05, sx: rx, sy: ry, dir: [end[0] - from[0], end[1] - from[1]] })
      sa(glow, 'opacity', 0.3 * seg(t, 0.5, 0.9) * (1 - seg(t, KT, KT + 0.3)))
      sa(glow, 'transform', `translate(${rx.toFixed(1)} ${(ry - 30 * persp(ry)).toFixed(1)})`)

      // The keeper on his line until he comes for it.
      if (how === 'keeper' && t > KT - 0.55) {
        const f = seg(t, KT - 0.55, KT)
        dive(kp, 320, LINE + 6, lerp(320, end[0], 0.9), lerp(LINE + 6, end[1] + 4, ease(f)) - 10, f, seg(t, KT, KT + 0.5))
      } else ready(kp, lerp(320, end[0], 0.25 * run), LINE + 6, t)

      // The pass: from the passer to the runner's stride (0.55 to 1.05 s); then the ball at his feet.
      // He plays it, then follows the move up the pitch, a step behind.
      const pf = 0.8 * ease(seg(t, 0.75, KT + 0.6))
      put(passer, lerp(passFrom[0], end[0] - side * 70, pf), lerp(passFrom[1], end[1] + 34, pf), 0, 1)
      passer.face?.(t < 0.75 ? 'side' : 'back', side)
      if (t < 0.75) passer.kick(seg(t, 0.35, 0.65))
      else passer.run(t * 14, t < KT + 0.6 ? 1 : 0)
      const meet: [number, number] = [lerp(from[0], end[0], 0.2), lerp(from[1], end[1], 0.2)]
      let bx: number, by: number, bg: number
      if (t < 0.55) [bx, by, bg] = [passFrom[0] + 10, passFrom[1] + 4, passFrom[1] + 4]
      else if (t < 1.05) {
        const f = seg(t, 0.55, 1.05),
          p = bez([passFrom, [lerp(passFrom[0], meet[0], 0.5), Math.min(passFrom[1], meet[1]) - 26], meet], f)
        ;[bx, by, bg] = [p[0], p[1] + 4, lerp(passFrom[1], meet[1], f) + 4]
      } else if (t < KT) [bx, by, bg] = [rx + side * -8, ry + 4, ry + 4]
      else [bx, by, bg] = [rx, ry + 4, ry + 4]

      // The runner: racing at the box, the ball at his feet.
      const s = persp(ry)
      sh.face?.('back')
      sh.mood('focus')
      if (t < KT) {
        put(sh, rx, ry, 0, 1)
        sh.run(t * 15, t > 0.5 ? 1 : 0.3)
      }
      // The covering centre back tracks him in from the other side.
      const bkx = lerp(lerp(320, lx, 0.3), rx - side * 34, seg(t, 0.8, KT)),
        bky = lerp(204, ry - 6, seg(t, 0.8, KT))
      put(back, bkx, bky, 0, 1)
      back.face?.('front')
      back.run(t * 13, t > 0.8 && t < KT + 0.2 ? 1 : 0)

      // The defender who ends it, and how.
      const dx0 = rx + side * 120,
        dy0 = ry - 34
      if (how === 'tackle') {
        // He slides in from the side (contact at KT): the ball squirts away, the runner goes over in a puff of dust.
        const f = ease(seg(t, KT - 0.6, KT))
        put(df, lerp(dx0, rx + side * 18, f), lerp(dy0, ry + 6, f), f * side * -70, 1)
        df.face?.('side', -side)
        df.mood('angry')
        if (t < KT - 0.6) df.run(t * 14, 1)
        else df.pose(6, -6, -30, -120)
        if (t >= KT) {
          const g = seg(t, KT, KT + 0.8)
          ;[bx, by, bg] = [
            lerp(rx, rx - side * 150, ease(g)),
            lerp(ry + 4, ry + 40, g) - Math.sin(Math.PI * g) * 30,
            lerp(ry + 4, ry + 40, g),
          ]
          put(sh, rx + side * 20 * g, ry + 10 * g, side * 90 * ease(seg(t, KT, KT + 0.4)), 1)
          sh.mood('shock')
          sh.pose(50, 20, -150, -150, 0.5, 0.5)
        }
        puff(rx, ry + 6 * s, seg(t, KT, KT + 0.9))
      } else if (how === 'intercept') {
        // He reads the last ball: steps across, and the pass is his.
        const f = ease(seg(t, KT - 0.7, KT - 0.1))
        put(df, lerp(dx0, rx - side * 6, f), lerp(dy0, ry - 22, f), 0, 1)
        df.face?.('front')
        df.mood(t > KT ? 'joy' : 'focus')
        if (t < KT - 0.1) df.run(t * 14, 1)
        else df.kick(seg(t, KT - 0.1, KT + 0.3))
        if (t >= KT - 0.1) {
          const g = seg(t, KT - 0.1, KT + 1.0)
          ;[bx, by, bg] = [lerp(rx - side * 6, rx - side * 260, ease(g)), lerp(ry - 18, ry + 70, g), lerp(ry - 18, ry + 70, g)]
          sh.face?.('front')
          sh.mood('angry')
          put(sh, rx, ry, 0, 1)
          sh.despair()
        }
      } else if (how === 'clear') {
        // In the box: a centre back gets there first and hoofs it into the night sky.
        const f = ease(seg(t, KT - 0.6, KT))
        put(df, lerp(dx0, rx - side * 14, f), lerp(dy0, ry - 16, f), 0, 1)
        df.face?.('front')
        df.mood('angry')
        if (t < KT - 0.2) df.run(t * 14, 1)
        else df.kick(seg(t, KT - 0.2, KT + 0.15))
        if (t >= KT) {
          const g = seg(t, KT, KT + 1.2)
          ;[bx, by, bg] = [
            lerp(rx, rx - side * 260, g),
            lerp(ry, ry - 10, g) - Math.sin(Math.PI * Math.min(1, g * 0.9)) * 230,
            lerp(ry + 4, ry + 60, g),
          ]
          put(sh, rx, ry, 0, 1)
          sh.despair()
        }
      } else {
        // The keeper's: he smothers it at the runner's feet, the runner hurdles him.
        put(df, lerp(dx0, rx + side * 50, seg(t, 0.8, KT)), dy0, 0, 1)
        df.face?.('back')
        df.run(t * 13, t < KT ? 1 : 0)
        if (t >= KT) {
          ;[bx, by, bg] = [lerp(320, end[0], 0.9), end[1] + 2, end[1] + 4]
          const g = seg(t, KT, KT + 0.5)
          put(sh, rx + side * 30 * g, ry - 10 * g, 0, 1, Math.sin(Math.PI * g) * 24)
          sh.pose(40, -40, 90, -90)
          sh.mood('shock')
        }
      }
      b.set(bx, by, bg, t * (t < KT ? 900 : 1400))

      // The key moment: the stands' gasp, a ring, the comic word, a jolt.
      ring(rx, ry - 10, seg(t, KT, KT + 0.45), 12)
      thud(rx + side * 40, ry - 70 * s, seg(t, KT, KT + 0.7))
      shakeIt(svg, 5 * seg(t, KT, KT + 0.04) * (1 - seg(t, KT + 0.05, KT + 0.5)), t)
      head(seg(t, 0.1, 0.4) * (1 - seg(t, KT - 0.5, KT - 0.2)))
      tail(seg(t, KT + 0.3, KT + 0.7))
    },
  }
}
