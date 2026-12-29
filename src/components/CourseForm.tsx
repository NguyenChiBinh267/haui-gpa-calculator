import { useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, Save, X } from 'lucide-react'
import { LETTER_ORDER, isExcludedByDefault, parseNumberVi } from '../domain/grading'
import { createId } from '../domain/storage'
import type { CourseEntry, LetterGrade } from '../domain/types'

interface CourseFormProps {
  defaultSemester: string
  existingSemesters: string[]
  editingCourse: CourseEntry | null
  onSubmit: (course: CourseEntry) => void
  onCancelEdit: () => void
}

export function CourseForm({
  defaultSemester,
  existingSemesters,
  editingCourse,
  onSubmit,
  onCancelEdit,
}: CourseFormProps) {
  const [semester, setSemester] = useState(editingCourse?.semester ?? defaultSemester)
  const [code, setCode] = useState(editingCourse?.code ?? '')
  const [name, setName] = useState(editingCourse?.name ?? '')
  const [credits, setCredits] = useState(editingCourse ? String(editingCourse.credits) : '3')
  const [gradeMode, setGradeMode] = useState<'score10' | 'letter'>(
    editingCourse && editingCourse.score10 === null && editingCourse.letter !== null
      ? 'letter'
      : 'score10'
  )
  const [score10, setScore10] = useState(
    editingCourse?.score10 !== null && editingCourse?.score10 !== undefined
      ? String(editingCourse.score10)
      : ''
  )
  const [letter, setLetter] = useState<LetterGrade>(editingCourse?.letter ?? 'B+')
  const [includeInGpa, setIncludeInGpa] = useState(editingCourse?.includeInGpa ?? true)
  const [manualToggle, setManualToggle] = useState(editingCourse !== null)
  const [error, setError] = useState<string | null>(null)

  const handleCodeOrNameChange = (nextCode: string, nextName: string) => {
    setCode(nextCode)
    setName(nextName)
    if (!manualToggle) {
      setIncludeInGpa(!isExcludedByDefault(nextCode, nextName))
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    const trimmedName = name.trim()
    const trimmedCode = code.trim().toUpperCase()
    const trimmedSemester = semester.trim() || defaultSemester || 'Học kỳ 1'
    const parsedCredits = parseNumberVi(credits)

    if (!trimmedName && !trimmedCode) {
      setError('Vui lòng nhập Tên học phần hoặc Mã học phần.')
      return
    }
    if (parsedCredits === null || parsedCredits <= 0 || parsedCredits > 20) {
      setError('Số tín chỉ không hợp lệ (cần trong khoảng 1 – 20).')
      return
    }

    let finalScore10: number | null = null
    let finalLetter: LetterGrade | null = null

    if (gradeMode === 'score10') {
      const parsedScore = parseNumberVi(score10)
      if (parsedScore === null || parsedScore < 0 || parsedScore > 10) {
        setError('Điểm hệ 10 không hợp lệ (cần trong khoảng 0 – 10).')
        return
      }
      finalScore10 = parsedScore
    } else {
      finalLetter = letter
    }

    onSubmit({
      id: editingCourse?.id ?? createId(),
      semester: trimmedSemester,
      code: trimmedCode,
      name: trimmedName || trimmedCode,
      credits: parsedCredits,
      score10: finalScore10,
      letter: finalLetter,
      includeInGpa,
      note:
        !includeInGpa && isExcludedByDefault(trimmedCode, trimmedName)
          ? 'Tự động bỏ tính GPA (môn điều kiện / ngoại ngữ FL)'
          : undefined,
    })

    if (!editingCourse) {
      setCode('')
      setName('')
      setScore10('')
      setManualToggle(false)
      setIncludeInGpa(true)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-xl border p-4 shadow-2xs ${
        editingCourse ? 'border-blue-300 bg-blue-50/30' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          {editingCourse ? 'Chỉnh sửa học phần' : 'Thêm học phần'}
        </h3>
        {editingCourse && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
            Hủy sửa
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-2">
          <label className="mb-1 block text-[11px] font-medium text-slate-600">Học kỳ</label>
          <input
            type="text"
            list="semester-suggestions"
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            placeholder="HK1 2024-2025"
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
          />
          <datalist id="semester-suggestions">
            {existingSemesters.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>

        <div className="lg:col-span-2">
          <label className="mb-1 block text-[11px] font-medium text-slate-600">
            Mã HP <span className="text-slate-400">(tùy chọn)</span>
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => handleCodeOrNameChange(e.target.value, name)}
            placeholder="IT6001"
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-mono text-xs text-slate-800 uppercase placeholder:normal-case focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <label className="mb-1 block text-[11px] font-medium text-slate-600">Tên học phần</label>
          <input
            type="text"
            value={name}
            onChange={(e) => handleCodeOrNameChange(code, e.target.value)}
            placeholder="VD: Cấu trúc dữ liệu và giải thuật"
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
          />
        </div>

        <div className="lg:col-span-1">
          <label className="mb-1 block text-[11px] font-medium text-slate-600">Tín chỉ</label>
          <input
            type="number"
            min="1"
            max="20"
            step="1"
            value={credits}
            onChange={(e) => setCredits(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs tabular-nums text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
          />
        </div>

        <div className="lg:col-span-2">
          <div className="mb-1 flex items-center justify-between">
            <label className="text-[11px] font-medium text-slate-600">Điểm</label>
            <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setGradeMode('score10')}
                className={`rounded px-1.5 py-0.5 font-medium transition ${
                  gradeMode === 'score10'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Hệ 10
              </button>
              <button
                type="button"
                onClick={() => setGradeMode('letter')}
                className={`rounded px-1.5 py-0.5 font-medium transition ${
                  gradeMode === 'letter'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Chữ
              </button>
            </div>
          </div>
          {gradeMode === 'score10' ? (
            <input
              type="text"
              inputMode="decimal"
              value={score10}
              onChange={(e) => setScore10(e.target.value)}
              placeholder="VD: 8.2"
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs tabular-nums text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
            />
          ) : (
            <select
              value={letter}
              onChange={(e) => setLetter(e.target.value as LetterGrade)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
            >
              {LETTER_ORDER.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-end lg:col-span-2">
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-blue-700"
          >
            {editingCourse ? (
              <>
                <Save className="h-3.5 w-3.5" />
                Lưu cập nhật
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                Thêm môn
              </>
            )}
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 select-none">
          <input
            type="checkbox"
            checked={includeInGpa}
            onChange={(e) => {
              setIncludeInGpa(e.target.checked)
              setManualToggle(true)
            }}
            className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span>
            Tính vào GPA / CPA{' '}
            <span className="text-slate-400">(tự bỏ chọn với GDQP-AN, Tiếng Anh FL)</span>
          </span>
        </label>
        {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
      </div>
    </form>
  )
}
