// Private leagues (Sprint 13): the types from docs/api/openapi.yaml, and small helpers the screens share.
import { intlLocale, t } from '../lib/i18n'
import type { components } from './schema'

export type League = components['schemas']['League']
export type LeagueClub = components['schemas']['LeagueClub']
export type LeaguePlayer = components['schemas']['LeaguePlayer']
export type JoinRequest = components['schemas']['JoinRequest']

/** League rounds for N teams: home and away, and with an odd count every team rests twice [PLAN 2.4]. */
export const roundsFor = (teams: number) => (teams % 2 === 0 ? 2 * (teams - 1) : 2 * teams)
/** The first round of the last quarter, rounded up as the server does (LeagueFactory::lockFromRound). */
export const lockFromRound = (rounds: number) => rounds - Math.ceil(rounds / 4) + 1

/** A date as the design shows it, in the device's own time zone with Latin digits: «السبت 17 أكتوبر · 21:00». */
export function when(iso: string): string {
  const d = new Date(iso)
  const day = new Intl.DateTimeFormat(intlLocale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(d)
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(d)
  return `${day} · ${time}`
}

export const END_MODES = { renew: 'موسم جديد بنفس الدوري', end: 'ينتهي الدوري' } as const

export const STATUS = { waiting: 'لم يبدأ', running: 'جارٍ', finished: 'انتهى' } as const

/** "3م"، "1.5م" (Sprint 80 M1)، "500 ألف"; in English 3M, 1.5M. */
export function budget(v: number): string {
  if (v >= 1_000_000) {
    const m = v / 1_000_000
    const n = Number.isInteger(m) ? String(m) : m.toFixed(1)
    return t('{n}م', { n })
  }
  return t('{n} ألف', { n: Math.round(v / 1000) })
}

/** A club's objectives in words (Sprint 33): the place in the league and the stage in the cup. */
const CUP_STAGES: Record<string, string> = {
  r32: 'دور الـ32',
  r16: 'دور الـ16',
  qf: 'ربع النهائي',
  sf: 'نصف النهائي',
  final: 'النهائي',
  winner: 'البطولة',
}
export function leagueGoal(o: { target: number; kind: string }): string {
  if (o.kind === 'title') return t('الفوز باللقب')
  if (o.kind === 'survive') return t('البقاء: المركز {n} أو أفضل', { n: o.target })
  return t('المركز {n} أو أفضل', { n: o.target })
}
export const cupGoal = (stage: string) => t('الوصول إلى {v0}', { v0: t(CUP_STAGES[stage] ?? stage) })
export const cupStage = (stage: string | null | undefined) => (stage === 'out' ? t('خرج مبكراً') : t(CUP_STAGES[stage ?? ''] ?? stage ?? ''))
