import { Pencil, Trash2 } from 'lucide-react'
import type { CourseEntry, LetterGrade, SemesterSummary } from '../domain/types'

interface SemesterSectionProps {
  summary: SemesterSummary
  onEdit: (course: CourseEntry) => void
  onDelete: (id: string) => void
  onToggleInclude: (id: string) => void
  onDeleteSemester: (semester: string) => void
}

function letterBadgeClass(letter: LetterGrade | null): string {
  switch (letter) {
    case 'A':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-200'
    case 'B+':
    case 'B':
      return 'bg-blue-50 text-blue-700 ring-blue-200'
    case 'C+':
    case 'C':
      return 'bg-sky-50 text-sky-700 ring-sky-200'
    case 'D+':
    case 'D':
      return 'bg-amber-50 text-amber-700 ring-amber-200'
    case 'F':
      return 'bg-rose-50 text-rose-700 ring-rose-200'
    default:
      return 'bg-slate-100 text-slate-500 ring-slate-200'
  }
}

export function SemesterSection({
  summary,
  onEdit,
  onDelete,
  onToggleInclude,
  onDeleteSemester,
}: SemesterSectionProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="text-sm font-semibold text-slate-900">{summary.semester}</h3>
          <span className="text-xs text-slate-500 tabular-nums">
            {summary.courses.length} môn · {summary.gpaCredits} TC tính điểm
            {summary.failedCredits > 0 && (
              <span className="ml-1.5 font-medium text-rose-600">
                ({summary.failedCredits} TC nợ)
              </span>
            )}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs tabular-nums">
            <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-slate-600">
              GPA 4:{' '}
              <strong className="font-semibold text-slate-900">
                {summary.gpa4 !== null ? summary.gpa4.toFixed(2) : '—'}
              </strong>
            </span>
            {summary.gpa10 !== null && (
              <span className="hidden rounded-md border border-slate-200 bg-white px-2.5 py-1 text-slate-600 sm:inline">
                GPA 10:{' '}
                <strong className="font-semibold text-slate-900">
                  {summary.gpa10.toFixed(2)}
                </strong>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onDeleteSemester(summary.semester)}
            className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            title={`Xóa toàn bộ ${summary.semester}`}
            aria-label={`Xóa toàn bộ ${summary.semester}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="border-b border-slate-100 bg-white text-[11px] font-medium text-slate-500">
            <tr>
              <th className="w-24 px-4 py-2.5">Mã HP</th>
              <th className="px-3 py-2.5">Tên học phần</th>
              <th className="w-16 px-3 py-2.5 text-center">TC</th>
              <th className="w-20 px-3 py-2.5 text-center">Hệ 10</th>
              <th className="w-20 px-3 py-2.5 text-center">Điểm chữ</th>
              <th className="w-16 px-3 py-2.5 text-center">Hệ 4</th>
              <th className="w-20 px-3 py-2.5 text-center">Tính GPA</th>
              <th className="w-20 px-4 py-2.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {summary.courses.map((course) => {
              const isSuperseded = course.includeInGpa && course.isRepeated && !course.isCountedAttempt
              return (
                <tr
                  key={course.id}
                  className={`transition hover:bg-slate-50/80 ${
                    !course.includeInGpa ? 'bg-slate-50/40 text-slate-400' : ''
                  }`}
                >
                  <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">
                    {course.code || '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`font-medium ${
                          !course.includeInGpa
                            ? 'text-slate-500'
                            : isSuperseded
                              ? 'text-slate-500 line-through decoration-slate-300'
                              : 'text-slate-800'
                        }`}
                      >
                        {course.name}
                      </span>
                      {course.includeInGpa && course.isRepeated && course.isCountedAttempt && (
                        <span className="inline-flex rounded-full bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700 ring-1 ring-inset ring-blue-200">
                          Lần tính CPA
                        </span>
                      )}
                      {isSuperseded && (
                        <span className="inline-flex rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 ring-1 ring-inset ring-slate-200">
                          Không tính CPA
                        </span>
                      )}
                      {!course.includeInGpa && (
                        <span
                          className="inline-flex rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500"
                          title={course.note}
                        >
                          {course.code.toUpperCase().startsWith('FL')
                            ? 'Tiếng Anh (FL)'
                            : course.code.toUpperCase().startsWith('DC') ||
                                course.code.toUpperCase().startsWith('QP')
                              ? 'GDQP-AN'
                              : 'Loại trừ'}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-center tabular-nums">{course.credits}</td>
                  <td className="px-3 py-2.5 text-center tabular-nums">
                    {course.score10 !== null ? course.score10.toFixed(1) : '—'}
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <span
                      className={`inline-flex min-w-[30px] items-center justify-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${letterBadgeClass(course.effectiveLetter)}`}
                    >
                      {course.effectiveLetter ?? '—'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-center font-medium tabular-nums">
                    {course.effectiveScore4 !== null ? course.effectiveScore4.toFixed(1) : '—'}
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      checked={course.includeInGpa}
                      onChange={() => onToggleInclude(course.id)}
                      className="h-3.5 w-3.5 cursor-pointer rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      aria-label={`Tính GPA cho ${course.name}`}
                    />
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(course)}
                        className="rounded-md p-1 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                        title="Chỉnh sửa"
                        aria-label={`Sửa ${course.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(course.id)}
                        className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        title="Xóa môn"
                        aria-label={`Xóa ${course.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
