// [Sprint 84 P2-P4] A painted big moment (paint.ts MOMENTS) in place of a director's cutaway, for that cutaway's own
// length: the picture under a slow camera (a drift and a zoom), mirrored for the away side, framed in the moving side's
// real colour, with the code's effects over it (confetti, a flash, the rain) and the moment's title. Still for a
// reduced-motion screen.
import { t as tr } from '../../../lib/i18n'
import { confetti, tint } from '../effects'
import { title } from '../figures'
import { K, RAIN, SMOOTH, type Scene, type Side, el, ease, nextId, sa, seg } from '../kit'
import type { MomentKind, MomentPick } from '../paint'

const WORDS: Record<MomentKind, string> = {
  goal: 'هدف!',
  celebrate: 'هدف!',
  save: 'تصدٍّ رائع',
  over: 'فوق العارضة',
  penalty: 'ركلة جزاء',
  red: 'طرد!',
  var: 'الفار',
  end: 'نهاية المباراة',
  stands: 'فرحة الجماهير',
  tunnel: 'إلى غرف الملابس',
  blackout: 'انقطاع الكهرباء!',
  bicycle: 'مقصية!',
  nolook: 'تمريرة دون نظر!',
  nutmeg: 'كوبري!',
  double: 'تصدٍّ مزدوج!',
  rant: 'المدرب غاضب!',
}

const TOP = 64

export function panel(m: MomentPick, side: Side, dur: number): Scene {
  const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const svg = el('svg', { viewBox: '0 0 640 340' }),
    id = 'p' + nextId()
  // The stage's own gradients and filters (the title reads them by the scene's id).
  const defs = el('defs', {}, svg)
  const gold = el('linearGradient', { id: `gold${id}`, x1: 0, y1: 0, x2: 1, y2: 0 }, defs)
  for (const [o, c] of [
    [0, '#C08A0C'],
    [0.5, '#FFD36B'],
    [1, '#C08A0C'],
  ] as const)
    el('stop', { offset: o, 'stop-color': c }, gold)
  const glow = el('filter', { id: `glow${id}`, x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs)
  el('feGaussianBlur', { stdDeviation: 4 }, glow)
  svg.dataset.id = id
  el('rect', { width: 640, height: 340, fill: '#040B1C' }, svg)
  svg.world = el('g', {}, svg)
  const cam = svg.world,
    pic = el('g', m.flip ? { transform: 'translate(640 0) scale(-1 1)' } : {}, cam)
  // The picture fills the screen under the title's band (0 to 64), its top never cropped (the red card, the referee's
  // hands are up there): it covers the width and the rest of the height, the bottom (calm grass) cropped instead.
  const s = Math.max(640 / m.w, (340 - TOP) / m.h),
    w = m.w * s,
    h = m.h * s
  el('image', { href: m.src, x: (640 - w) / 2, y: TOP, width: w, height: h, preserveAspectRatio: 'none' }, pic)
  // The moving side's colour: a glow at the edges.
  const kit = K(side).kit
  el('rect', { x: 3, y: 3, width: 634, height: 334, rx: 6, fill: 'none', stroke: kit, 'stroke-width': 6, opacity: 0.85 }, svg)
  el('rect', { width: 640, height: 340, fill: 'none', stroke: 'rgba(4,11,28,.55)', 'stroke-width': 18 }, svg)
  const rain = RAIN && m.kind !== 'end' && m.kind !== 'tunnel'
  if (rain) {
    const g = el('g', { stroke: 'rgba(200,215,235,.4)', 'stroke-width': 1.1 }, svg)
    for (let i = 0; i < (SMOOTH ? 30 : 80); i++) {
      const x = (i * 73) % 680,
        y = ((i * 41) % 360) - 20
      el('line', { x1: x, y1: y, x2: x - 5, y2: y + 30 }, g)
    }
  }
  const party = ['goal', 'celebrate', 'stands', 'bicycle', 'nolook', 'nutmeg'].includes(m.kind) ? confetti(svg, 40) : null
  const flash = m.kind === 'red' ? tint(svg, '#EF4444') : m.kind === 'var' || m.kind === 'goal' ? tint(svg, '#FFFFFF') : null
  const tt = title(svg, tr(WORDS[m.kind]), m.kind === 'red' || m.kind === 'rant' ? '#EF4444' : undefined)
  return {
    dur,
    svg,
    update(t: number) {
      const f = still ? 0 : t / dur
      // Ken Burns: from 1.04 to 1.12, drifting the way the moment moves (to the right, or the left when mirrored).
      const z = 1.04 + 0.08 * ease(f),
        dx = (m.flip ? 1 : -1) * 14 * f
      sa(cam, 'transform', `translate(${320 + dx} ${TOP}) scale(${z.toFixed(4)}) translate(-320 -${TOP})`)
      party?.(still ? 0 : seg(t, 0.15, dur) * 2.4)
      flash?.(still ? 0 : 0.55 * (1 - seg(t, 0, 0.35)))
      tt(seg(t, 0.25, 0.7))
    },
  }
}
