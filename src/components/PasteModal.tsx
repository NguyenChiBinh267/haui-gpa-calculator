import { useMemo, useState } from 'react'
import { AlertCircle, Check, ClipboardPaste, X } from 'lucide-react'
import {
  COLUMN_FIELD_LABELS,
  buildCoursesFromParsedTable,
  parsePastedTranscript,
} from '../domain/parser'
import { createId } from '../domain/storage'
import type { ColumnField, CourseEntry } from '../domain/types'

interface PasteModalProps {
  isOpen: boolean
  defaultSemester: string
  onClose: () => void
  onImport: (courses: CourseEntry[]) => void
}

const COLUMN_FIELD_OPTIONS: ColumnField[] = [
  'ignore',
  'semester',
  'code',
  'name',
  'credits',
  'score10',
  'letter',
]

export function PasteModal({ isOpen, defaultSemester, onClose, onImport }: PasteModalProps) {
  const [rawText, setRawText] = useState('')
  const [fallbackSemester, setFallbackSemester] = useState(defaultSemester || 'Học kỳ 1')
  const [customMapping, setCustomMapping] = useState<ColumnField[] | null>(null)

  const parsed = useMemo(() => {
    if (!rawText.trim()) return null
    return parsePastedTranscript(rawText)
  }, [rawText])

  const activeMapping = useMemo(() => {
    if (!parsed) return []
    if (customMapping && customMapping.length === parsed.headers.length) return customMapping
    return parsed.mapping
  }, [parsed, customMapping])

  const previewResult = useMemo(() => {
    if (!parsed || activeMapping.length === 0) return { courses: [], skippedRows: 0 }
    return buildCoursesFromParsedTable(parsed.rows, activeMapping, fallbackSemester, createId)
  }, [parsed, activeMapping, fallbackSemester])

  if (!isOpen) return null

  const handleTextChange = (value: string) => {
    setRawText(value)
    setCustomMapping(null)
  }

  const handleMappingChange = (colIndex: number, field: ColumnField) => {
    const next = [...activeMapping]
    // Keep each meaningful field unique across columns
    if (field !== 'ignore') {
      for (let i = 0; i < next.length; i++) {
        if (i !== colIndex && next[i] === field) next[i] = 'ignore'
      }
    }
    next[colIndex] = field
    setCustomMapping(next)
  }

  const handleConfirm = () => {
    if (previewResult.courses.length === 0) return
    onImport(previewResult.courses)
    setRawText('')
    setCustomMapping(null)
    onClose()
  }

  const handleClose = () => {
    setRawText('')
    setCustomMapping(null)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <ClipboardPaste className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Dán bảng điểm từ sv.haui.edu.vn
              </h2>
              <p className="text-xs text-slate-500">
                Bôi đen bảng điểm trên trang Kết quả học tập → Ctrl+C → dán vào ô bên dưới
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Dữ liệu bảng điểm (ngăn cách bằng Tab, dấu |, hoặc nhiều dấu cách)
              </label>
              <textarea
                value={rawText}
                onChange={(e) => handleTextChange(e.target.value)}
                rows={5}
                placeholder={`Ví dụ:\nSTT\tMã học phần\tTên học phần\tSố tín chỉ\tĐiểm tổng kết\tĐiểm chữ\n1\tIT6001\tCấu trúc dữ liệu và giải thuật\t3\t8.2\tB+\n2\tPE6001\tGiáo dục thể chất 1\t2\t7.5\tB`}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Học kỳ mặc định
              </label>
              <input
                type="text"
                value={fallbackSemester}
                onChange={(e) => setFallbackSemester(e.target.value)}
                placeholder="VD: HK1 2024-2025"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
              />
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                Áp dụng nếu bảng không có cột Học kỳ hoặc dòng tiêu đề kỳ học.
              </p>
            </div>
          </div>

          {parsed && parsed.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <div className="space-y-0.5">
                  {parsed.warnings.map((w, i) => (
                    <p key={i}>{w}</p>
                  ))}
                </div>
              </div>
            </div>
          )}

          {parsed && parsed.headers.length >= 2 && (
            <div className="space-y-3">
              <div>
                <h3 className="text-xs font-semibold text-slate-700">
                  Bước 1: Kiểm tra &amp; chỉnh ánh xạ cột ({parsed.rows.length} dòng dữ liệu)
                </h3>
                <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="bg-slate-50">
                      <tr>
                        {parsed.headers.map((header, idx) => (
                          <th
                            key={idx}
                            className="min-w-[130px] border-b border-r border-slate-200 px-2.5 py-2 font-medium text-slate-600 last:border-r-0"
                          >
                            <div className="mb-1.5 truncate text-[11px] text-slate-500" title={header}>
                              {header}
                            </div>
                            <select
                              value={activeMapping[idx] ?? 'ignore'}
                              onChange={(e) =>
                                handleMappingChange(idx, e.target.value as ColumnField)
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
                            >
                              {COLUMN_FIELD_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {COLUMN_FIELD_LABELS[opt]}
                                </option>
                              ))}
                            </select>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsed.rows.slice(0, 5).map((row, rIdx) => (
                        <tr key={rIdx} className="bg-white">
                          {parsed.headers.map((_, cIdx) => (
                            <td
                              key={cIdx}
                              className={`max-w-[200px] truncate border-r border-slate-100 px-2.5 py-1.5 last:border-r-0 ${
                                activeMapping[cIdx] === 'ignore'
                                  ? 'text-slate-300'
                                  : 'text-slate-700'
                              }`}
                            >
                              {row[cIdx] || '—'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-700">
                    Bước 2: Xem trước môn hợp lệ sẽ thêm
                  </h3>
                  <span className="text-xs text-slate-500 tabular-nums">
                    Hợp lệ:{' '}
                    <strong className="text-emerald-700">{previewResult.courses.length}</strong>
                    {previewResult.skippedRows > 0 && (
                      <>
                        {' · '}Bỏ qua:{' '}
                        <strong className="text-amber-700">{previewResult.skippedRows}</strong>
                      </>
                    )}
                  </span>
                </div>
                {previewResult.courses.length > 0 ? (
                  <div className="mt-2 max-h-48 overflow-y-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50 text-slate-500">
                        <tr>
                          <th className="px-3 py-1.5 font-medium">Học kỳ</th>
                          <th className="px-3 py-1.5 font-medium">Mã HP</th>
                          <th className="px-3 py-1.5 font-medium">Tên học phần</th>
                          <th className="px-3 py-1.5 text-center font-medium">TC</th>
                          <th className="px-3 py-1.5 text-center font-medium">Điểm</th>
                          <th className="px-3 py-1.5 text-center font-medium">Tính GPA</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {previewResult.courses.map((c) => (
                          <tr key={c.id} className="bg-white">
                            <td className="px-3 py-1.5 text-slate-500">{c.semester}</td>
                            <td className="px-3 py-1.5 font-mono text-[11px] text-slate-600">
                              {c.code || '—'}
                            </td>
                            <td className="px-3 py-1.5 text-slate-800">{c.name}</td>
                            <td className="px-3 py-1.5 text-center tabular-nums text-slate-700">
                              {c.credits}
                            </td>
                            <td className="px-3 py-1.5 text-center tabular-nums text-slate-700">
                              {c.score10 !== null ? c.score10.toFixed(1) : c.letter}
                            </td>
                            <td className="px-3 py-1.5 text-center">
                              {c.includeInGpa ? (
                                <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                                  Có
                                </span>
                              ) : (
                                <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                                  Loại trừ
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="mt-2 rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-500">
                    Chưa tìm thấy dòng hợp lệ. Hãy kiểm tra lại ánh xạ cột (cần Tên/Mã HP, Số tín chỉ và Điểm).
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={previewResult.courses.length === 0}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <Check className="h-3.5 w-3.5" />
            Nhập {previewResult.courses.length} môn học
          </button>
        </div>
      </div>
    </div>
  )
}
