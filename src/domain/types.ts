export type LetterGrade = 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D+' | 'D' | 'F'

export type RetakeMode = 'latest' | 'best'

export interface GradeScaleEntry {
  letter: LetterGrade
  minScore10: number
  score4: number
  label: string
  passing: boolean
}

export interface CourseEntry {
  id: string
  semester: string
  code: string
  name: string
  credits: number
  /** Score on 10-point scale (rounded to 1 decimal when entered). Null if entered by letter only. */
  score10: number | null
  /** Official or explicitly entered letter grade. Prioritized over score10 conversion when present. */
  letter: LetterGrade | null
  /** Whether this course counts toward GPA/CPA (false for GDQP-AN, FL English, or manually excluded). */
  includeInGpa: boolean
  /** Optional note about why excluded or parsed. */
  note?: string
}

export interface ResolvedCourse extends CourseEntry {
  effectiveLetter: LetterGrade | null
  effectiveScore4: number | null
  /** Key used for grouping retakes/improvements. */
  groupKey: string
  /** True when another attempt of the same course exists in the transcript. */
  isRepeated: boolean
  /** True when this attempt is the one counted toward CPA (latest or highest depending on retakeMode). */
  isCountedAttempt: boolean
  /** True when course is passing (D or above). */
  isPassing: boolean | null
}

export interface SemesterSummary {
  semester: string
  courses: ResolvedCourse[]
  /** Credits of courses included in GPA calculation for this semester. */
  gpaCredits: number
  /** Total credits passed in this semester (among GPA courses). */
  passedCredits: number
  /** Credits failed (F) in this semester (among GPA courses). */
  failedCredits: number
  /** Total credits including excluded courses. */
  totalCredits: number
  gpa4: number | null
  gpa10: number | null
}

export type AcademicStanding = 'Xuất sắc' | 'Giỏi' | 'Khá' | 'Trung bình' | 'Yếu' | 'Chưa có dữ liệu'

export interface TranscriptSummary {
  semesters: SemesterSummary[]
  resolvedCourses: ResolvedCourse[]
  /** Unique counted-attempt credits in CPA (passing + currently failed unique courses). */
  cpaCredits: number
  /** Credits of unique courses that have passed (D or above) and count in CPA. */
  accumulatedCredits: number
  /** Credits of unique courses whose counted attempt is still F (debt). */
  debtCredits: number
  /** Total credits of excluded courses (GDQP-AN, FL English, manual). */
  excludedCredits: number
  /** Sum of credits of repeated/retaken non-counted attempts (for >5% graduation notice). */
  retakeCredits: number
  /** Percentage of retake credits over total counted unique GPA credits. */
  retakeRatioPercent: number
  cpa4: number | null
  cpa10: number | null
  standing: AcademicStanding
  /** True if student has non-counted retakes exceeding 5% of total GPA credits. */
  exceedsRetakeThreshold: boolean
}

export interface TargetCpaResult {
  feasible: boolean
  requiredGpa4: number | null
  suggestedLetter: string
  message: string
}

export type ColumnField = 'ignore' | 'semester' | 'code' | 'name' | 'credits' | 'score10' | 'letter'

export interface ParsedTableResult {
  delimiter: 'tab' | 'pipe' | 'spaces'
  headers: string[]
  rows: string[][]
  hasHeaderRow: boolean
  mapping: ColumnField[]
  warnings: string[]
}
