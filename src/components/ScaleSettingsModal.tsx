import { useState } from 'react'
import { RotateCcw, Settings2, X } from 'lucide-react'
import { DEFAULT_HAUI_SCALE, TT08_SCALE, cloneScale, normalizeScale } from '../domain/grading'
import type { GradeScaleEntry, RetakeMode } from '../domain/types'

interface ScaleSettingsModalProps {
  isOpen: boolean
  scale: GradeScaleEntry[]
  retakeMode: RetakeMode
  onClose: () => void
  onSave: (nextScale: GradeScaleEntry[], nextRetakeMode: RetakeMode) => void
}

export function ScaleSettingsModal({
  isOpen,
  scale,
  retakeMode,
  onClose,
  onSave,
}: ScaleSettingsModalProps) {
  const [draft, setDraft] = useState<GradeScaleEntry[]>(() => cloneScale(scale))
  const [draftRetakeMode, setDraftRetakeMode] = useState<RetakeMode>(retakeMode)

  if (!isOpen) return null

  const updateField = (
    letter: GradeScaleEntry['letter'],
    field: 'minScore10' | 'score4',
    value: string
  ) => {
    const num = Number(value)
    if (!Number.isFinite(num)) return
    setDraft((prev) =>
      prev.map((entry) => (entry.letter === letter ? { ...entry, [field]: num } : entry))
    )
  }

  const handleReset = () => {
    setDraft(cloneScale(DEFAULT_HAUI_SCALE))
    setDraftRetakeMode('latest')
  }

  const handleSave = () => {
    onSave(normalizeScale(draft), draftRetakeMode)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Settings2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Cài đặt thang điểm &amp; quy tắc tính
              </h2>
              <p className="text-xs text-slate-500">
                Mặc định khớp theo bảng điểm thực tế trên sv.haui.edu.vn
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-700">
              Quy tắc học lại / học cải thiện
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDraftRetakeMode('latest')}
                className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                  draftRetakeMode === 'latest'
                    ? 'border-blue-300 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <div className="font-semibold">Lấy lần học gần nhất</div>
                <div className="mt-0.5 text-[11px] opacity-80">Khớp với sv.haui.edu.vn</div>
              </button>
              <button
                type="button"
                onClick={() => setDraftRetakeMode('best')}
                className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                  draftRetakeMode === 'best'
                    ? 'border-blue-300 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <div className="font-semibold">Lấy điểm cao nhất</div>
                <div className="mt-0.5 text-[11px] opacity-80">So sánh giữa các lần học</div>
              </button>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700">Chọn nhanh thang điểm</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setDraft(cloneScale(DEFAULT_HAUI_SCALE))}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  HaUI (7.7 / 6.2 / 4.7)
                </button>
                <button
                  type="button"
                  onClick={() => setDraft(cloneScale(TT08_SCALE))}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  TT08 (8.0 / 6.5 / 5.0)
                </button>
              </div>
            </div>

          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">Điểm chữ</th>
                  <th className="px-3 py-2 font-medium">Mức điểm hệ 10 tối thiểu</th>
                  <th className="px-3 py-2 font-medium">Hệ 4</th>
                  <th className="px-3 py-2 font-medium">Đánh giá</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {draft.map((entry) => (
                  <tr key={entry.letter} className="bg-white">
                    <td className="px-3 py-2 font-semibold text-slate-900">{entry.letter}</td>
                    <td className="px-3 py-2">
                      {entry.letter === 'F' ? (
                        <span className="text-slate-400">0.0 (dưới mức D)</span>
                      ) : (
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="10"
                          value={entry.minScore10}
                          onChange={(e) => updateField(entry.letter, 'minScore10', e.target.value)}
                          className="w-20 rounded-lg border border-slate-200 px-2 py-1 tabular-nums text-slate-800 focus:border-blue-500 focus:outline-none"
                        />
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="4"
                        value={entry.score4}
                        onChange={(e) => updateField(entry.letter, 'score4', e.target.value)}
                        className="w-20 rounded-lg border border-slate-200 px-2 py-1 tabular-nums text-slate-800 focus:border-blue-500 focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2 text-slate-500">{entry.label}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] text-slate-500">
            Khi dán bảng từ sv.haui.edu.vn có sẵn cột <strong>Điểm chữ</strong>, tool luôn ưu tiên
            giữ đúng điểm chữ gốc của trường.
          </p>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-200/70"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Khôi phục mặc định
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-blue-700"
            >
              Lưu thay đổi
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
