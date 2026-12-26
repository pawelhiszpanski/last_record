import { chapters, missions, type Mission, type Medal } from './case'
import type { Language } from './language'
import {decodeStudy,type Study} from './learning'

interface RecordTime {
  latest: number
  best: number
}

export interface Draft {
  sql: string
  hints: number
  solution: boolean
  elapsed: number
}

export interface Progress {
  library?:number
  study: Study
  councilNotice?: 'early' | 'late'
  disposition?: 'public' | 'private' | 'verified'
  voteDeferred?: boolean
  notebook?: string
  times: Record<string, Partial<Record<Medal, RecordTime>>>
  drafts: Record<string, Draft>
  introSeen?: boolean
  language?: Language
  lessons: Record<string, boolean>
  seen?: string[]
  corroborated?: boolean
  approach?: 'private' | 'official' | 'wait'
}

const storageKey = 'ostatni-rekord-v1'

export function load(): Progress {
  try {
    const stored = localStorage.getItem(storageKey)
    if (stored) {
      return decodeProgress(JSON.parse(stored))
    }
  } catch {
    // The game can still run with progress in memory.
  }
  return { times: {}, drafts: {}, lessons: {},study:{} }
}

export function decodeProgress(value: unknown): Progress {
  type SavedProgress = Partial<Omit<Progress, 'times' | 'drafts'>> & {
    times?: Record<string, Partial<Record<Medal | 'normal' | 'easy', RecordTime>>>
    drafts?: Record<string, Draft | string>
  }
  const parsed = value && typeof value === 'object' ? value as SavedProgress : {}
  const times: Progress['times'] = {}
  const drafts: Progress['drafts'] = {}
  const validTime = (record?: RecordTime) => record && Number.isFinite(record.latest) && record.latest >= 0 &&
    Number.isFinite(record.best) && record.best >= 0 ? { latest: record.latest, best: record.best } : undefined

  for (const mission of missions) {
    const id = mission.id
    const record = parsed.times?.[id]
    const gold = validTime(record?.gold ?? record?.normal)
    const silver = validTime(record?.silver ?? record?.easy)
    if (gold || silver) times[id] = { gold, silver }

    const draft = parsed.drafts?.[id]
    if (draft && typeof draft === 'object' && typeof draft.sql === 'string') {
      drafts[id] = {
        sql: draft.sql,
        hints: Number.isInteger(draft.hints) ? Math.min(mission.hints.length, Math.max(0, draft.hints)) : 0,
        solution: draft.solution === true,
        elapsed: Number.isFinite(draft.elapsed) && draft.elapsed >= 0 ? draft.elapsed : 0,
      }
    } else if (!times[id]) {
      const normal = parsed.drafts?.[id + '/normal']
      const easy = parsed.drafts?.[id + '/easy']
      const sql = normal || easy
      if (typeof sql === 'string' && sql) drafts[id] = { sql, hints: 0, solution: Boolean(!normal && easy), elapsed: 0 }
    }
  }
  const lessons = Object.fromEntries(chapters
    .filter(chapter => parsed.lessons?.[chapter.number] === true)
    .map(chapter => [chapter.number, true]))
  return {
    study:decodeStudy(parsed.study), times, drafts, lessons, notebook: typeof parsed.notebook === 'string' ? parsed.notebook : '',
    library:Number.isInteger(parsed.library)&&parsed.library!>=0&&parsed.library!<=4?parsed.library:0,
    seen: Array.isArray(parsed.seen) ? parsed.seen.filter(id => typeof id === 'string') : [],
    corroborated: typeof parsed.corroborated === 'boolean' ? parsed.corroborated : undefined,
    approach: parsed.approach === 'private' || parsed.approach === 'official' || parsed.approach === 'wait' ? parsed.approach : undefined,
    introSeen: parsed.introSeen === true,
    language: parsed.language === 'en' || parsed.language === 'pl' ? parsed.language : undefined,
    councilNotice: parsed.councilNotice === 'early' || parsed.councilNotice === 'late' ? parsed.councilNotice : undefined,
    disposition: parsed.disposition && ['public', 'private', 'verified'].includes(parsed.disposition) ? parsed.disposition : undefined,
    voteDeferred: typeof parsed.voteDeferred === 'boolean' ? parsed.voteDeferred : undefined,
  }
}

export function save(progress: Progress): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress))
    return true
  } catch {
    return false
  }
}

export const completed = (progress: Progress, id: string) => Boolean(progress.times[id]?.silver || progress.times[id]?.gold)

export function available(progress: Progress, mission: Mission): boolean {
  if (completed(progress, mission.id)) return true
  if (mission.id === '09') return completed(progress, '07')
  if (mission.id === 'D01') return completed(progress, '08') && completed(progress, '09') &&
    (progress.approach !== 'official' || completed(progress, 'T07')) &&
    (progress.approach !== 'wait' || completed(progress, 'T02'))
  if (mission.id === 'F01' && !completed(progress, 'D01')) return false
  const optionalGate: Record<string, string> = { T07: '06', T08: '20', T01: '03', T02: '09', T03: '12', T04: '15', T05: '18', T06: '21' }
  if (optionalGate[mission.id]) return completed(progress, optionalGate[mission.id])
  const sequence = missions.filter(item => !item.id.startsWith('T'))
  const previous = sequence[sequence.indexOf(mission) - 1]
  return !previous || completed(progress, previous.id)
}

export function recordTime(progress: Progress, id: string, medal: Medal, elapsed: number) {
  const records = progress.times[id] ??= {}
  records[medal] = { latest: elapsed, best: Math.min(elapsed, records[medal]?.best ?? elapsed) }
}

export function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  return [Math.floor(seconds / 60), seconds % 60].map(part => String(part).padStart(2, '0')).join(':')
}
