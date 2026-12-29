import {
  getExclusionReason,
  isExcludedByDefault,
  parseLetterGrade,
  parseNumberVi,
  stripVietnameseDiacritics,
} from './grading'
import type { ColumnField, CourseEntry, ParsedTableResult } from './types'

export const COLUMN_FIELD_LABELS: Record<ColumnField, string> = {
  ignore: 'Bỏ qua',
  semester: 'Học kỳ',
  code: 'Mã học phần',
  name: 'Tên học phần',
  credits: 'Số tín chỉ',
  score10: 'Điểm hệ 10',
  letter: 'Điểm chữ',
}

function cleanMarkdownLinks(text: string): string {
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim()
}

function detectDelimiter(lines: string[]): 'tab' | 'pipe' | 'spaces' {
  const tabCount = lines.filter((l) => l.includes('\t')).length
  if (tabCount >= Math.max(1, Math.floor(lines.length * 0.4))) return 'tab'

  const pipeCount = lines.filter((l) => l.includes('|')).length
  if (pipeCount >= Math.max(1, Math.floor(lines.length * 0.4))) return 'pipe'

  return 'spaces'
}

function splitRow(line: string, delimiter: 'tab' | 'pipe' | 'spaces'): string[] {
  if (delimiter === 'tab') {
    return line.split('\t').map((cell) => cleanMarkdownLinks(cell))
  }
  if (delimiter === 'pipe') {
    return line
      .split('|')
      .map((cell) => cleanMarkdownLinks(cell))
      .filter((cell, idx, arr) => !((idx === 0 || idx === arr.length - 1) && cell === ''))
  }
  return line.split(/\s{2,}/).map((cell) => cleanMarkdownLinks(cell))
}

function guessFieldFromHeader(header: string): ColumnField | null {
  const norm = stripVietnameseDiacritics(header).toLowerCase().trim()
  if (!norm) return null
  if (
    norm === 'stt' ||
    norm === '#' ||
    norm === 'tt' ||
    norm === 'ma in' ||
    norm === 'y kien' ||
    norm.startsWith('lan ')
  ) {
    return 'ignore'
  }
  if (norm.includes('hoc ky') || norm.includes('ky hoc') || norm === 'hk' || norm === 'semester') {
    return 'semester'
  }
  if (
    norm.includes('ma hoc phan') ||
    norm.includes('ma hp') ||
    norm.includes('ma mon') ||
    norm === 'mahp' ||
    norm === 'code'
  ) {
    return 'code'
  }
  if (
    norm.includes('ten hoc phan') ||
    norm.includes('ten hp') ||
    norm.includes('ten mon') ||
    norm === 'hoc phan' ||
    norm === 'mon hoc' ||
    norm === 'name'
  ) {
    return 'name'
  }
  if (
    norm.includes('so tin chi') ||
    norm.includes('tin chi') ||
    norm === 'stc' ||
    norm === 'tc' ||
    norm === 'credits'
  ) {
    return 'credits'
  }
  if (norm.includes('diem chu') || norm === 'chu' || norm === 'letter' || norm === 'grade') {
    return 'letter'
  }
  if (
    norm.includes('he 4') ||
    norm.includes('diem so') ||
    norm.includes('diem 4') ||
    norm.includes('tx') ||
    norm.includes('kttx') ||
    norm.includes('phuc khao') ||
    norm.includes('diem thi') ||
    norm.includes('giua ky') ||
    norm.includes('chuyen can') ||
    norm.includes('ket thuc') ||
    norm.includes('ghi chu') ||
    norm.includes('xep loai') ||
    norm.includes('ket qua') ||
    norm.includes('dat') ||
    norm.includes('lan hoc')
  ) {
    return 'ignore'
  }
  if (
    norm.includes('tong ket') ||
    norm.includes('he 10') ||
    norm.includes('diem 10') ||
    norm.includes('diem tk') ||
    norm.includes('tkhp') ||
    norm.includes('tbm') ||
    norm === 'diem'
  ) {
    return 'score10'
  }
  return null
}

function isLikelyCourseCode(value: string): boolean {
  const v = value.trim().toUpperCase()
  return /^[A-Z]{2,5}\d{3,5}$/.test(v)
}

function isLikelySemester(value: string): boolean {
  const norm = stripVietnameseDiacritics(value).toLowerCase().trim()
  return (
    norm.startsWith('hk') ||
    norm.startsWith('hoc ky') ||
    /^\d{4}\s*[-–]\s*\d{4}/.test(norm) ||
    /^\d{4}[1-3]$/.test(norm)
  )
}

function inferMappingFromData(rows: string[][], colCount: number): ColumnField[] {
  const mapping: ColumnField[] = Array(colCount).fill('ignore')
  const used = new Set<ColumnField>()

  const pick = (col: number, field: ColumnField) => {
    if (mapping[col] !== 'ignore' || used.has(field)) return
    mapping[col] = field
    used.add(field)
  }

  const sample = rows.slice(0, 20)

  // Pass 1: high-signal columns (code, semester, letter)
  for (let col = 0; col < colCount; col++) {
    const cells = sample.map((r) => (r[col] ?? '').trim()).filter(Boolean)
    if (cells.length === 0) continue

    const codeRatio = cells.filter(isLikelyCourseCode).length / cells.length
    if (codeRatio >= 0.6) {
      // Skip HaUI's "Mã in" column (HPxxxx) if a primary "Mã HP" column already matched
      pick(col, 'code')
      continue
    }

    const semRatio = cells.filter(isLikelySemester).length / cells.length
    if (semRatio >= 0.6) {
      pick(col, 'semester')
      continue
    }

    const letterRatio = cells.filter((c) => parseLetterGrade(c) !== null).length / cells.length
    if (letterRatio >= 0.6) {
      pick(col, 'letter')
      continue
    }
  }

  // Pass 2: course name (longest average text that isn't numeric or already mapped)
  let bestNameCol = -1
  let bestNameScore = 0
  for (let col = 0; col < colCount; col++) {
    if (mapping[col] !== 'ignore') continue
    const cells = sample.map((r) => (r[col] ?? '').trim()).filter(Boolean)
    if (cells.length === 0) continue
    const nonNumeric = cells.filter((c) => parseNumberVi(c) === null && parseLetterGrade(c) === null)
    if (nonNumeric.length / cells.length < 0.7) continue
    const avgLen = nonNumeric.reduce((sum, c) => sum + c.length, 0) / nonNumeric.length
    if (avgLen > bestNameScore && avgLen >= 4) {
      bestNameScore = avgLen
      bestNameCol = col
    }
  }
  if (bestNameCol >= 0) pick(bestNameCol, 'name')

  // Pass 3: credits (small numbers 1..12 allowing .5 like HaUI's 1.5 TC, skipping STT)
  for (let col = 0; col < colCount; col++) {
    if (mapping[col] !== 'ignore') continue
    const cells = sample.map((r) => (r[col] ?? '').trim()).filter(Boolean)
    if (cells.length === 0) continue
    const nums = cells.map(parseNumberVi).filter((n): n is number => n !== null)
    if (nums.length / cells.length < 0.7) continue

    const isSequentialIndex =
      col === 0 &&
      nums.length >= 2 &&
      nums.every((n, i) => Number.isInteger(n) && n === i + 1)
    if (isSequentialIndex) continue

    const allValidCredits = nums.every(
      (n) => n >= 0.5 && n <= 12 && Math.abs(n * 2 - Math.round(n * 2)) < 1e-6
    )
    if (allValidCredits) {
      pick(col, 'credits')
      break
    }
  }

  // Pass 4: score10 (prefer columns right before Điểm 4 / Điểm chữ)
  const letterIdx = mapping.indexOf('letter')
  let bestScoreCol = -1
  let bestScoreRank = -1
  for (let col = 0; col < colCount; col++) {
    if (mapping[col] !== 'ignore') continue
    if (letterIdx >= 0 && col > letterIdx) continue
    const cells = sample.map((r) => (r[col] ?? '').trim()).filter(Boolean)
    if (cells.length === 0) continue
    const nums = cells.map(parseNumberVi).filter((n): n is number => n !== null)
    if (nums.length / cells.length < 0.6) continue
    const inRange = nums.every((n) => n >= 0 && n <= 10)
    if (!inRange) continue

    const isSequentialIndex =
      col === 0 &&
      nums.length >= 2 &&
      nums.every((n, i) => Number.isInteger(n) && n === i + 1)
    if (isSequentialIndex) continue

    const hasDecimal = nums.some((n) => !Number.isInteger(n))
    const hasAboveFour = nums.some((n) => n > 4)
    const isTwoBeforeLetter = letterIdx >= 0 && col === letterIdx - 2
    const rank = (isTwoBeforeLetter ? 30 : 0) + (hasDecimal ? 10 : 0) + (hasAboveFour ? 20 : 0) + col
    if (rank > bestScoreRank) {
      bestScoreRank = rank
      bestScoreCol = col
    }
  }
  if (bestScoreCol >= 0) pick(bestScoreCol, 'score10')

  return mapping
}

export function parsePastedTranscript(rawText: string): ParsedTableResult {
  const warnings: string[] = []
  const rawLines = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0)

  if (rawLines.length === 0) {
    return {
      delimiter: 'tab',
      headers: [],
      rows: [],
      hasHeaderRow: false,
      mapping: [],
      warnings: ['Chưa có dữ liệu để phân tích.'],
    }
  }

  const delimiter = detectDelimiter(rawLines)
  const splitRows = rawLines.map((line) => splitRow(line, delimiter))
  const colCount = Math.max(...splitRows.map((r) => r.length), 0)

  if (colCount < 2) {
    return {
      delimiter,
      headers: ['Cột 1'],
      rows: splitRows,
      hasHeaderRow: false,
      mapping: ['ignore'],
      warnings: [
        'Không tách được cột. Hãy copy nguyên bảng từ trang kết quả học tập (có dấu Tab hoặc phân cách bằng dấu | / nhiều dấu cách).',
      ],
    }
  }

  const paddedRows = splitRows.map((r) => {
    const copy = [...r]
    while (copy.length < colCount) copy.push('')
    return copy
  })

  // Detect header row by matching known Vietnamese/English column keywords
  const firstRow = paddedRows[0]
  const headerGuesses = firstRow.map(guessFieldFromHeader)
  const matchedHeaders = headerGuesses.filter((g) => g !== null).length
  const hasHeaderRow = matchedHeaders >= 2

  const headers = hasHeaderRow
    ? firstRow.map((h, i) => h || `Cột ${i + 1}`)
    : Array.from({ length: colCount }, (_, i) => `Cột ${i + 1}`)
  const dataRows = hasHeaderRow ? paddedRows.slice(1) : paddedRows

  let mapping: ColumnField[]
  if (hasHeaderRow) {
    const used = new Set<ColumnField>()
    mapping = headerGuesses.map((g) => {
      if (!g || g === 'ignore' || used.has(g)) return 'ignore'
      used.add(g)
      return g
    })
    const inferred = inferMappingFromData(dataRows, colCount)
    for (let i = 0; i < colCount; i++) {
      if (mapping[i] === 'ignore' && inferred[i] !== 'ignore' && !used.has(inferred[i])) {
        mapping[i] = inferred[i]
        used.add(inferred[i])
      }
    }
  } else {
    mapping = inferMappingFromData(dataRows, colCount)
  }

  if (!mapping.includes('name') && !mapping.includes('code')) {
    warnings.push('Chưa tự nhận diện được cột Tên học phần. Bạn hãy chọn thủ công bên dưới.')
  }
  if (!mapping.includes('credits')) {
    warnings.push('Chưa tự nhận diện được cột Số tín chỉ. Bạn hãy chọn thủ công bên dưới.')
  }
  if (!mapping.includes('score10') && !mapping.includes('letter')) {
    warnings.push('Chưa tự nhận diện được cột Điểm hệ 10 hoặc Điểm chữ.')
  }

  return {
    delimiter,
    headers,
    rows: dataRows,
    hasHeaderRow,
    mapping,
    warnings,
  }
}

export function buildCoursesFromParsedTable(
  rows: string[][],
  mapping: ColumnField[],
  defaultSemester: string,
  createId: () => string
): { courses: CourseEntry[]; skippedRows: number } {
  const idxOf = (field: ColumnField) => mapping.indexOf(field)
  const iSem = idxOf('semester')
  const iCode = idxOf('code')
  const iName = idxOf('name')
  const iCredits = idxOf('credits')
  const iScore10 = idxOf('score10')
  const iLetter = idxOf('letter')

  const courses: CourseEntry[] = []
  let skippedRows = 0
  let currentSemester = defaultSemester.trim() || 'Học kỳ 1'

  for (const row of rows) {
    const nonEmptyCells = row.map((c) => c.trim()).filter(Boolean)
    if (nonEmptyCells.length === 1 && isLikelySemester(nonEmptyCells[0])) {
      currentSemester = nonEmptyCells[0]
      continue
    }

    const code = iCode >= 0 ? (row[iCode] ?? '').trim().toUpperCase() : ''
    const name = iName >= 0 ? cleanMarkdownLinks(row[iName] ?? '') : ''
    const semRaw = iSem >= 0 ? (row[iSem] ?? '').trim() : ''
    const creditsRaw = iCredits >= 0 ? (row[iCredits] ?? '').trim() : ''
    const score10Raw = iScore10 >= 0 ? (row[iScore10] ?? '').trim() : ''
    const letterRaw = iLetter >= 0 ? (row[iLetter] ?? '').trim() : ''

    const creditsNum = parseNumberVi(creditsRaw)
    const score10Num = parseNumberVi(score10Raw)
    const letter = parseLetterGrade(letterRaw)

    const validName = name || code
    const validCredits = creditsNum !== null && creditsNum > 0 && creditsNum <= 20
    const validScore10 = score10Num !== null && score10Num >= 0 && score10Num <= 10
    const validGrade = validScore10 || letter !== null

    if (!validName || !validCredits || !validGrade) {
      skippedRows++
      continue
    }

    const semester = semRaw || currentSemester
    if (semRaw) currentSemester = semRaw

    const excluded = isExcludedByDefault(code, name)
    courses.push({
      id: createId(),
      semester,
      code,
      name: name || code,
      credits: creditsNum,
      score10: validScore10 ? score10Num : null,
      // Always keep official letter grade from HaUI transcript when present!
      letter,
      includeInGpa: !excluded,
      note: excluded ? getExclusionReason(code, name) : undefined,
    })
  }

  return { courses, skippedRows }
}
