import type {
  AcademicStanding,
  CourseEntry,
  GradeScaleEntry,
  LetterGrade,
  ResolvedCourse,
  RetakeMode,
  SemesterSummary,
  TargetCpaResult,
  TranscriptSummary,
} from './types'

export const LETTER_ORDER: LetterGrade[] = ['A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F']

/**
 * Default HaUI grading scale observed directly on sv.haui.edu.vn transcripts:
 * A >= 8.5, B+ >= 7.7, B >= 7.0, C+ >= 6.2, C >= 5.5, D+ >= 4.7, D >= 4.0, F < 4.0
 */
export const DEFAULT_HAUI_SCALE: GradeScaleEntry[] = [
  { letter: 'A', minScore10: 8.5, score4: 4.0, label: 'Giỏi', passing: true },
  { letter: 'B+', minScore10: 7.7, score4: 3.5, label: 'Khá', passing: true },
  { letter: 'B', minScore10: 7.0, score4: 3.0, label: 'Khá', passing: true },
  { letter: 'C+', minScore10: 6.2, score4: 2.5, label: 'Trung bình', passing: true },
  { letter: 'C', minScore10: 5.5, score4: 2.0, label: 'Trung bình', passing: true },
  { letter: 'D+', minScore10: 4.7, score4: 1.5, label: 'TB yếu', passing: true },
  { letter: 'D', minScore10: 4.0, score4: 1.0, label: 'TB yếu', passing: true },
  { letter: 'F', minScore10: 0.0, score4: 0.0, label: 'Kém', passing: false },
]

/**
 * Alternative Thông tư 08/2021/TT-BGDĐT preset.
 */
export const TT08_SCALE: GradeScaleEntry[] = [
  { letter: 'A', minScore10: 8.5, score4: 4.0, label: 'Giỏi', passing: true },
  { letter: 'B+', minScore10: 8.0, score4: 3.5, label: 'Khá giỏi', passing: true },
  { letter: 'B', minScore10: 7.0, score4: 3.0, label: 'Khá', passing: true },
  { letter: 'C+', minScore10: 6.5, score4: 2.5, label: 'Trung bình khá', passing: true },
  { letter: 'C', minScore10: 5.5, score4: 2.0, label: 'Trung bình', passing: true },
  { letter: 'D+', minScore10: 5.0, score4: 1.5, label: 'Trung bình yếu', passing: true },
  { letter: 'D', minScore10: 4.0, score4: 1.0, label: 'Đạt tối thiểu', passing: true },
  { letter: 'F', minScore10: 0.0, score4: 0.0, label: 'Không đạt', passing: false },
]

export function cloneScale(scale: GradeScaleEntry[]): GradeScaleEntry[] {
  return scale.map((entry) => ({ ...entry }))
}

export function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

/**
 * Sort scale entries descending by minScore10 while keeping F anchored at the bottom.
 */
export function normalizeScale(scale: GradeScaleEntry[]): GradeScaleEntry[] {
  return [...scale].sort((a, b) => {
    if (a.letter === 'F') return 1
    if (b.letter === 'F') return -1
    return b.minScore10 - a.minScore10
  })
}

export function score10ToGradeEntry(score10: number, scale: GradeScaleEntry[]): GradeScaleEntry {
  const rounded = round1(Math.max(0, Math.min(10, score10)))
  const ordered = normalizeScale(scale)
  for (const entry of ordered) {
    if (entry.letter === 'F') return entry
    if (rounded >= entry.minScore10) return entry
  }
  return ordered[ordered.length - 1]
}

export function letterToGradeEntry(letter: LetterGrade, scale: GradeScaleEntry[]): GradeScaleEntry {
  const found = scale.find((entry) => entry.letter === letter)
  return found ?? DEFAULT_HAUI_SCALE.find((entry) => entry.letter === letter)!
}

/**
 * Resolve effective letter/4-point grade.
 * Prioritizes official `letter` from the transcript when present (so HaUI's exact grade always wins),
 * and falls back to converting `score10` using the configured scale.
 */
export function resolveEffectiveGrade(
  course: CourseEntry,
  scale: GradeScaleEntry[]
): { letter: LetterGrade | null; score4: number | null; passing: boolean | null } {
  if (course.letter !== null) {
    const entry = letterToGradeEntry(course.letter, scale)
    return { letter: entry.letter, score4: entry.score4, passing: entry.passing }
  }
  if (course.score10 !== null && Number.isFinite(course.score10)) {
    const entry = score10ToGradeEntry(course.score10, scale)
    return { letter: entry.letter, score4: entry.score4, passing: entry.passing }
  }
  return { letter: null, score4: null, passing: null }
}

export function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
}

export function normalizeCourseName(name: string): string {
  return stripVietnameseDiacritics(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/**
 * Auto-detect courses excluded from HaUI's official "Tổng số tín chỉ tích lũy" & CPA:
 * - DC* (Giáo dục quốc phòng & an ninh / Quân sự chung / Đường lối QP&AN)
 * - FL* (Tiếng Anh CNTT cơ bản / Tiếng Anh CNTT)
 * Note: PE* (GDTC) on sv.haui.edu.vn DOES have Điểm 4/Điểm chữ and IS counted in CPA/tích lũy
 * (verified on real student transcript: 115 academic + 4 PE = 119.0 TC), so PE* stays included by default.
 * Users can still toggle PE* or any course manually.
 */
export function isExcludedByDefault(code: string, name: string): boolean {
  const normCode = code.trim().toUpperCase()
  const normName = normalizeCourseName(name)

  if (
    normCode.startsWith('DC') ||
    normCode.startsWith('QP') ||
    normCode.startsWith('GDQP') ||
    normCode.startsWith('FL')
  ) {
    return true
  }

  const excludedKeywords = [
    'giao duc quoc phong',
    'quoc phong an ninh',
    'quoc phong va an ninh',
    'duong loi qp an',
    'duong loi qp&an',
    'cong tac quoc phong',
    'quan su chung',
    'ky thuat chien dau bo binh',
    'gdqp',
    'chung chi ngoai ngu',
    'chuan dau ra',
  ]
  if (excludedKeywords.some((kw) => normName.includes(kw))) {
    return true
  }

  return false
}

export function getExclusionReason(code: string, name: string): string | undefined {
  const normCode = code.trim().toUpperCase()
  const normName = normalizeCourseName(name)
  if (normCode.startsWith('FL') || normName.includes('tieng anh')) {
    return 'Ngoại ngữ (FL) — không tính CPA tích lũy'
  }
  if (
    normCode.startsWith('DC') ||
    normCode.startsWith('QP') ||
    normCode.startsWith('GDQP') ||
    normName.includes('quoc phong') ||
    normName.includes('quan su') ||
    normName.includes('bo binh')
  ) {
    return 'GDQP-AN — không tính CPA tích lũy'
  }
  return undefined
}

export function buildGroupKey(course: CourseEntry): string {
  const code = course.code.trim().toUpperCase().replace(/\s+/g, '')
  if (code) return `CODE:${code}`
  return `NAME:${normalizeCourseName(course.name)}`
}

export function getAcademicStanding(cpa4: number | null): AcademicStanding {
  if (cpa4 === null || !Number.isFinite(cpa4)) return 'Chưa có dữ liệu'
  if (cpa4 >= 3.6) return 'Xuất sắc'
  if (cpa4 >= 3.2) return 'Giỏi'
  if (cpa4 >= 2.5) return 'Khá'
  if (cpa4 >= 2.0) return 'Trung bình'
  return 'Yếu'
}

export function compareSemesterNames(a: string, b: string): number {
  const numA = a.match(/\d+/g)?.map(Number) ?? []
  const numB = b.match(/\d+/g)?.map(Number) ?? []
  const len = Math.max(numA.length, numB.length)
  for (let i = 0; i < len; i++) {
    const va = numA[i] ?? -1
    const vb = numB[i] ?? -1
    if (va !== vb) return va - vb
  }
  return a.localeCompare(b, 'vi')
}

function compareAttempts(a: ResolvedCourse, b: ResolvedCourse): number {
  const s4a = a.effectiveScore4 ?? -1
  const s4b = b.effectiveScore4 ?? -1
  if (s4a !== s4b) return s4a - s4b

  const s10a = a.score10 ?? -1
  const s10b = b.score10 ?? -1
  if (s10a !== s10b) return s10a - s10b

  return 0
}

export function calculateTranscriptSummary(
  courses: CourseEntry[],
  scale: GradeScaleEntry[],
  retakeMode: RetakeMode = 'latest'
): TranscriptSummary {
  // Step 1: resolve effective grades and group keys
  const resolved: ResolvedCourse[] = courses.map((course) => {
    const { letter, score4, passing } = resolveEffectiveGrade(course, scale)
    return {
      ...course,
      effectiveLetter: letter,
      effectiveScore4: score4,
      groupKey: buildGroupKey(course),
      isRepeated: false,
      isCountedAttempt: true,
      isPassing: passing,
    }
  })

  // Step 2: group GPA-included courses to mark retakes & select counted attempt
  const groups = new Map<string, ResolvedCourse[]>()
  for (const item of resolved) {
    if (!item.includeInGpa || !item.groupKey) continue
    if (item.groupKey === 'NAME:') continue
    const list = groups.get(item.groupKey) ?? []
    list.push(item)
    groups.set(item.groupKey, list)
  }

  let retakeCredits = 0
  for (const group of groups.values()) {
    if (group.length <= 1) continue

    let countedIdx = 0
    if (retakeMode === 'latest') {
      // Pick the last graded attempt (preserving transcript order).
      for (let i = group.length - 1; i >= 0; i--) {
        if (group[i].effectiveScore4 !== null) {
          countedIdx = i
          break
        }
      }
    } else {
      for (let i = 1; i < group.length; i++) {
        if (compareAttempts(group[i], group[countedIdx]) > 0) {
          countedIdx = i
        }
      }
    }

    group.forEach((item, idx) => {
      item.isRepeated = true
      item.isCountedAttempt = idx === countedIdx
      if (idx !== countedIdx && item.effectiveScore4 !== null && item.credits > 0) {
        retakeCredits += item.credits
      }
    })
  }

  // Step 3: group by semester for per-semester GPA (uses each semester's own grade)
  const semesterMap = new Map<string, ResolvedCourse[]>()
  for (const item of resolved) {
    const sem = item.semester.trim() || 'Chưa phân kỳ'
    const list = semesterMap.get(sem) ?? []
    list.push(item)
    semesterMap.set(sem, list)
  }

  const sortedSemesterNames = [...semesterMap.keys()].sort(compareSemesterNames)
  const semesters: SemesterSummary[] = sortedSemesterNames.map((semester) => {
    const semCourses = semesterMap.get(semester) ?? []
    let gpaCredits = 0
    let passedCredits = 0
    let failedCredits = 0
    let totalCredits = 0
    let weighted4 = 0
    let weighted10 = 0
    let creditsWith10 = 0

    for (const c of semCourses) {
      const cr = Math.max(0, c.credits)
      totalCredits += cr
      if (!c.includeInGpa || c.effectiveScore4 === null || cr <= 0) continue

      gpaCredits += cr
      weighted4 += c.effectiveScore4 * cr

      if (c.isPassing) {
        passedCredits += cr
      } else {
        failedCredits += cr
      }

      if (c.score10 !== null && Number.isFinite(c.score10)) {
        weighted10 += round1(c.score10) * cr
        creditsWith10 += cr
      }
    }

    return {
      semester,
      courses: semCourses,
      gpaCredits,
      passedCredits,
      failedCredits,
      totalCredits,
      gpa4: gpaCredits > 0 ? round2(weighted4 / gpaCredits) : null,
      gpa10: creditsWith10 > 0 ? round2(weighted10 / creditsWith10) : null,
    }
  })

  // Step 4: calculate cumulative CPA across counted attempts only
  let cpaCredits = 0
  let accumulatedCredits = 0
  let debtCredits = 0
  let excludedCredits = 0
  let cpaWeighted4 = 0
  let cpaWeighted10 = 0
  let cpaCreditsWith10 = 0

  for (const c of resolved) {
    const cr = Math.max(0, c.credits)
    if (!c.includeInGpa) {
      excludedCredits += cr
      continue
    }
    if (!c.isCountedAttempt || c.effectiveScore4 === null || cr <= 0) continue

    cpaCredits += cr
    cpaWeighted4 += c.effectiveScore4 * cr

    if (c.isPassing) {
      accumulatedCredits += cr
    } else {
      debtCredits += cr
    }

    if (c.score10 !== null && Number.isFinite(c.score10)) {
      cpaWeighted10 += round1(c.score10) * cr
      cpaCreditsWith10 += cr
    }
  }

  const cpa4 = cpaCredits > 0 ? round2(cpaWeighted4 / cpaCredits) : null
  const cpa10 = cpaCreditsWith10 > 0 ? round2(cpaWeighted10 / cpaCreditsWith10) : null
  const retakeRatioPercent = cpaCredits > 0 ? round1((retakeCredits / cpaCredits) * 100) : 0

  return {
    semesters,
    resolvedCourses: resolved,
    cpaCredits,
    accumulatedCredits,
    debtCredits,
    excludedCredits,
    retakeCredits,
    retakeRatioPercent,
    cpa4,
    cpa10,
    standing: getAcademicStanding(cpa4),
    exceedsRetakeThreshold: cpaCredits > 0 && retakeRatioPercent > 5,
  }
}

export function suggestLetterForGpa4(targetGpa4: number, scale: GradeScaleEntry[]): string {
  const ordered = [...scale].sort((a, b) => a.score4 - b.score4)
  for (const entry of ordered) {
    if (targetGpa4 <= entry.score4 + 1e-9) {
      return entry.letter
    }
  }
  return 'A'
}

export function calculateTargetCpa(
  currentCpa4: number,
  currentCredits: number,
  remainingCredits: number,
  targetCpa4: number,
  scale: GradeScaleEntry[]
): TargetCpaResult {
  if (remainingCredits <= 0) {
    return {
      feasible: false,
      requiredGpa4: null,
      suggestedLetter: '-',
      message: 'Vui lòng nhập số tín chỉ còn lại lớn hơn 0.',
    }
  }

  const safeCurrentCredits = Math.max(0, currentCredits)
  const safeCurrentCpa = safeCurrentCredits > 0 ? Math.max(0, Math.min(4, currentCpa4)) : 0
  const totalCredits = safeCurrentCredits + remainingCredits
  const required = (targetCpa4 * totalCredits - safeCurrentCpa * safeCurrentCredits) / remainingCredits
  const requiredRounded = round2(required)

  if (required > 4.0 + 1e-9) {
    return {
      feasible: false,
      requiredGpa4: requiredRounded,
      suggestedLetter: 'Không khả thi',
      message: `Cần trung bình ${requiredRounded.toFixed(2)}/4.00 cho ${remainingCredits} tín chỉ còn lại — vượt quá mức tối đa 4.00. Hãy cân nhắc học cải thiện thêm môn điểm thấp.`,
    }
  }

  if (required <= 0) {
    return {
      feasible: true,
      requiredGpa4: 0,
      suggestedLetter: 'D',
      message: `Bạn chỉ cần qua môn (≥ D / 1.0) trong ${remainingCredits} tín chỉ còn lại là đã giữ vững mục tiêu ${targetCpa4.toFixed(2)}.`,
    }
  }

  const suggestedLetter = suggestLetterForGpa4(required, scale)
  return {
    feasible: true,
    requiredGpa4: requiredRounded,
    suggestedLetter,
    message: `Cần đạt trung bình tối thiểu ${requiredRounded.toFixed(2)}/4.00 (khoảng mức ${suggestedLetter}) trong ${remainingCredits} tín chỉ còn lại.`,
  }
}

export function parseLetterGrade(raw: string): LetterGrade | null {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '')
  if (
    cleaned === 'A' ||
    cleaned === 'B+' ||
    cleaned === 'B' ||
    cleaned === 'C+' ||
    cleaned === 'C' ||
    cleaned === 'D+' ||
    cleaned === 'D' ||
    cleaned === 'F'
  ) {
    return cleaned
  }
  return null
}

export function parseNumberVi(raw: string): number | null {
  const cleaned = raw.trim().replace(',', '.')
  if (!cleaned) return null
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null
  const num = Number(cleaned)
  return Number.isFinite(num) ? num : null
}
