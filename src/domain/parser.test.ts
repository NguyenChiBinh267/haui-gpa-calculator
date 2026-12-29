import { describe, expect, it } from 'vitest'
import { buildCoursesFromParsedTable, parsePastedTranscript } from './parser'

describe('parsePastedTranscript', () => {
  it('parses TSV table copied with Vietnamese headers and preserves official letter grade', () => {
    const raw = [
      'STT\tMã HP\tHọc phần\tSố tín chỉ\tĐiểm 10\tĐiểm chữ',
      '1\tIT1001\t[Môn chuyên ngành](https://sv.haui.edu.vn/example)\t3.0\t7.7\tB+',
      '2\tFL1001\tTiếng Anh 1\t5.0\t6.6\tC+',
      '3\tDC1001\tQuân sự chung\t1.5\t8.7\t',
      '4\tPE1001\tThể chất 1\t1.0\t7\tB',
    ].join('\n')

    const parsed = parsePastedTranscript(raw)
    expect(parsed.hasHeaderRow).toBe(true)
    expect(parsed.delimiter).toBe('tab')
    expect(parsed.mapping).toEqual(['ignore', 'code', 'name', 'credits', 'score10', 'letter'])

    let seq = 0
    const { courses, skippedRows } = buildCoursesFromParsedTable(
      parsed.rows,
      parsed.mapping,
      'HK1',
      () => `id-${++seq}`
    )
    expect(skippedRows).toBe(0)
    expect(courses).toHaveLength(4)
    expect(courses[0].name).toBe('Môn chuyên ngành')
    expect(courses[0].letter).toBe('B+')
    expect(courses[0].score10).toBe(7.7)
    expect(courses[0].includeInGpa).toBe(true)
    expect(courses[1].includeInGpa).toBe(false)
    expect(courses[2].includeInGpa).toBe(false)
    expect(courses[2].credits).toBe(1.5)
    expect(courses[3].includeInGpa).toBe(true)
  })

  it('infers columns when pasting without header row', () => {
    const raw = [
      '1\tIT1002\tMôn A\t4\t7.8\tB+',
      '2\tIT1003\tMôn B\t3\t9.0\tA',
    ].join('\n')

    const parsed = parsePastedTranscript(raw)
    expect(parsed.hasHeaderRow).toBe(false)
    expect(parsed.mapping).toContain('code')
    expect(parsed.mapping).toContain('name')
    expect(parsed.mapping).toContain('credits')
    expect(parsed.mapping).toContain('score10')
    expect(parsed.mapping).toContain('letter')

    let seq = 0
    const { courses } = buildCoursesFromParsedTable(
      parsed.rows,
      parsed.mapping,
      'HK2',
      () => `id-${++seq}`
    )
    expect(courses).toHaveLength(2)
    expect(courses[0].credits).toBe(4)
    expect(courses[0].letter).toBe('B+')
    expect(courses[1].score10).toBe(9.0)
  })
})
