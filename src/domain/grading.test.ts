import { describe, expect, it } from 'vitest'
import {
  DEFAULT_HAUI_SCALE,
  TT08_SCALE,
  calculateTargetCpa,
  calculateTranscriptSummary,
  getAcademicStanding,
  isExcludedByDefault,
  resolveEffectiveGrade,
  score10ToGradeEntry,
} from './grading'
import type { CourseEntry } from './types'

describe('score10ToGradeEntry', () => {
  it('converts boundary scores using HaUI scale (7.7 / 6.2 / 4.7)', () => {
    expect(score10ToGradeEntry(10, DEFAULT_HAUI_SCALE).letter).toBe('A')
    expect(score10ToGradeEntry(8.5, DEFAULT_HAUI_SCALE).letter).toBe('A')
    expect(score10ToGradeEntry(8.4, DEFAULT_HAUI_SCALE).letter).toBe('B+')
    expect(score10ToGradeEntry(7.7, DEFAULT_HAUI_SCALE).letter).toBe('B+')
    expect(score10ToGradeEntry(7.6, DEFAULT_HAUI_SCALE).letter).toBe('B')
    expect(score10ToGradeEntry(7.0, DEFAULT_HAUI_SCALE).letter).toBe('B')
    expect(score10ToGradeEntry(6.2, DEFAULT_HAUI_SCALE).letter).toBe('C+')
    expect(score10ToGradeEntry(5.5, DEFAULT_HAUI_SCALE).letter).toBe('C')
    expect(score10ToGradeEntry(4.7, DEFAULT_HAUI_SCALE).letter).toBe('D+')
    expect(score10ToGradeEntry(4.0, DEFAULT_HAUI_SCALE).letter).toBe('D')
    expect(score10ToGradeEntry(3.9, DEFAULT_HAUI_SCALE).letter).toBe('F')
  })

  it('supports TT08 preset when explicitly selected', () => {
    expect(score10ToGradeEntry(7.7, TT08_SCALE).letter).toBe('B')
    expect(score10ToGradeEntry(8.0, TT08_SCALE).letter).toBe('B+')
    expect(score10ToGradeEntry(6.2, TT08_SCALE).letter).toBe('C')
    expect(score10ToGradeEntry(6.5, TT08_SCALE).letter).toBe('C+')
  })

  it('prioritizes official transcript letter grade over score10 conversion', () => {
    const course: CourseEntry = {
      id: '1',
      semester: 'HK1',
      code: 'SUB101',
      name: 'Môn học A',
      credits: 2,
      score10: 7.7,
      letter: 'B+',
      includeInGpa: true,
    }
    const resolved = resolveEffectiveGrade(course, TT08_SCALE)
    expect(resolved.letter).toBe('B+')
    expect(resolved.score4).toBe(3.5)
  })
})

describe('isExcludedByDefault', () => {
  it('excludes FL and DC/QP courses by default', () => {
    expect(isExcludedByDefault('FL1001', 'Tiếng Anh 1')).toBe(true)
    expect(isExcludedByDefault('DC1001', 'Đường lối QP&AN')).toBe(true)
    expect(isExcludedByDefault('QP1001', 'Giáo dục quốc phòng')).toBe(true)
  })

  it('keeps academic and PE courses included by default', () => {
    expect(isExcludedByDefault('IT1001', 'Cấu trúc dữ liệu')).toBe(false)
    expect(isExcludedByDefault('PE1001', 'Thể chất 1')).toBe(false)
  })
})

describe('calculateTranscriptSummary', () => {
  it('supports latest attempt (default) vs best attempt', () => {
    const courses: CourseEntry[] = [
      {
        id: '1',
        semester: 'HK1',
        code: 'M101',
        name: 'Môn 1',
        credits: 3,
        score10: 7.4,
        letter: 'B',
        includeInGpa: true,
      },
      {
        id: '2',
        semester: 'HK2',
        code: 'M101',
        name: 'Môn 1',
        credits: 3,
        score10: 6.5,
        letter: 'C+',
        includeInGpa: true,
      },
    ]

    const latest = calculateTranscriptSummary(courses, DEFAULT_HAUI_SCALE, 'latest')
    expect(latest.cpaCredits).toBe(3)
    expect(latest.cpa4).toBe(2.5)
    expect(latest.retakeCredits).toBe(3)

    const best = calculateTranscriptSummary(courses, DEFAULT_HAUI_SCALE, 'best')
    expect(best.cpaCredits).toBe(3)
    expect(best.cpa4).toBe(3.0)
    expect(best.retakeCredits).toBe(3)
  })

  it('tracks debt credits when counted attempt is still F', () => {
    const courses: CourseEntry[] = [
      {
        id: '1',
        semester: 'HK1',
        code: 'M102',
        name: 'Môn 2',
        credits: 2,
        score10: 0,
        letter: 'F',
        includeInGpa: true,
      },
    ]
    const summary = calculateTranscriptSummary(courses, DEFAULT_HAUI_SCALE)
    expect(summary.cpa4).toBe(0)
    expect(summary.debtCredits).toBe(2)
    expect(summary.accumulatedCredits).toBe(0)
  })

  it('classifies academic standing thresholds correctly', () => {
    expect(getAcademicStanding(3.6)).toBe('Xuất sắc')
    expect(getAcademicStanding(3.2)).toBe('Giỏi')
    expect(getAcademicStanding(2.5)).toBe('Khá')
    expect(getAcademicStanding(2.0)).toBe('Trung bình')
    expect(getAcademicStanding(1.99)).toBe('Yếu')
    expect(getAcademicStanding(null)).toBe('Chưa có dữ liệu')
  })
})

describe('calculateTargetCpa', () => {
  it('computes feasible required GPA', () => {
    const res = calculateTargetCpa(3.0, 60, 40, 3.2, DEFAULT_HAUI_SCALE)
    expect(res.feasible).toBe(true)
    expect(res.requiredGpa4).toBe(3.5)
    expect(res.suggestedLetter).toBe('B+')
  })

  it('flags infeasible target above 4.0', () => {
    const res = calculateTargetCpa(2.5, 90, 10, 3.6, DEFAULT_HAUI_SCALE)
    expect(res.feasible).toBe(false)
    expect(res.requiredGpa4).toBeGreaterThan(4.0)
  })
})
