import {
  DEFAULT_HAUI_SCALE,
  TT08_SCALE,
  cloneScale,
  getExclusionReason,
  isExcludedByDefault,
} from './grading'
import type { CourseEntry, GradeScaleEntry, RetakeMode } from './types'

const STORAGE_KEY_V2 = 'haui-gpa-calculator:v2'
const STORAGE_KEY_V1 = 'haui-gpa-calculator:v1'

export interface PersistedState {
  courses: CourseEntry[]
  scale: GradeScaleEntry[]
  retakeMode: RetakeMode
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function isExactScale(a: GradeScaleEntry[], b: GradeScaleEntry[]): boolean {
  if (a.length !== b.length) return false
  return a.every(
    (item, idx) =>
      item.letter === b[idx].letter &&
      Math.abs(item.minScore10 - b[idx].minScore10) < 1e-6 &&
      Math.abs(item.score4 - b[idx].score4) < 1e-6
  )
}

function migrateV1ToV2(v1Raw: string): PersistedState {
  const parsed = JSON.parse(v1Raw) as {
    courses?: CourseEntry[]
    scale?: GradeScaleEntry[]
  }
  const courses = (Array.isArray(parsed.courses) ? parsed.courses : []).map((c) => {
    const code = (c.code ?? '').trim().toUpperCase()
    const excluded = isExcludedByDefault(code, c.name ?? '')
    const isPe = code.startsWith('PE')
    // Update defaults from v1 -> v2:
    // - Exclude FL* (English) & DC* (GDQP-AN)
    // - Re-include PE* (GDTC) which counts in sv.haui.edu.vn's 119.0 TC
    const includeInGpa = excluded ? false : isPe ? true : c.includeInGpa
    return {
      ...c,
      code,
      letter: c.letter ?? null,
      includeInGpa,
      note: excluded ? getExclusionReason(code, c.name ?? '') : undefined,
    }
  })

  const shouldReplaceScale =
    !Array.isArray(parsed.scale) || isExactScale(parsed.scale, TT08_SCALE)

  return {
    courses,
    scale: shouldReplaceScale ? cloneScale(DEFAULT_HAUI_SCALE) : parsed.scale!,
    retakeMode: 'latest',
  }
}

export function loadPersistedState(): PersistedState {
  const fallback: PersistedState = {
    courses: [],
    scale: cloneScale(DEFAULT_HAUI_SCALE),
    retakeMode: 'latest',
  }
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY_V2)
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<PersistedState>
      const courses = Array.isArray(parsed.courses) ? parsed.courses : []
      const scale =
        Array.isArray(parsed.scale) && parsed.scale.length === DEFAULT_HAUI_SCALE.length
          ? parsed.scale
          : cloneScale(DEFAULT_HAUI_SCALE)
      const retakeMode: RetakeMode = parsed.retakeMode === 'best' ? 'best' : 'latest'
      return { courses, scale, retakeMode }
    }

    const rawV1 = localStorage.getItem(STORAGE_KEY_V1)
    if (rawV1) {
      const migrated = migrateV1ToV2(rawV1)
      savePersistedState(migrated)
      return migrated
    }

    return fallback
  } catch {
    return fallback
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(state))
  } catch {
    // Ignore storage quota errors silently
  }
}
