import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, RefreshCw, Target } from 'lucide-react'
import { calculateTargetCpa, parseNumberVi } from '../domain/grading'
import type { GradeScaleEntry, TranscriptSummary } from '../domain/types'

interface TargetCpaPanelProps {
  summary: TranscriptSummary
  scale: GradeScaleEntry[]
}

const TARGET_PRESETS = [
  { label: 'Trung bình', value: 2.0 },
  { label: 'Khá', value: 2.5 },
  { label: 'Giỏi', value: 3.2 },
  { label: 'Xuất sắc', value: 3.6 },
]

export function TargetCpaPanel({ summary, scale }: TargetCpaPanelProps) {
  const [useManualBase, setUseManualBase] = useState(false)
  const [manualCpa, setManualCpa] = useState(summary.cpa4 !== null ? summary.cpa4.toFixed(2) : '3.00')
  const [manualCredits, setManualCredits] = useState(String(summary.cpaCredits || 60))
  const [targetCpaInput, setTargetCpaInput] = useState('3.20')
  const [remainingCreditsInput, setRemainingCreditsInput] = useState('30')

  const baseCpa = useManualBase ? (parseNumberVi(manualCpa) ?? 0) : (summary.cpa4 ?? 0)
  const baseCredits = useManualBase ? (parseNumberVi(manualCredits) ?? 0) : summary.cpaCredits
  const targetCpa = parseNumberVi(targetCpaInput) ?? 0
  const remainingCredits = parseNumberVi(remainingCreditsInput) ?? 0

  const result = useMemo(
    () => calculateTargetCpa(baseCpa, baseCredits, remainingCredits, targetCpa, scale),
    [baseCpa, baseCredits, remainingCredits, targetCpa, scale]
  )

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Target className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Tính điểm mục tiêu (Target CPA)</h2>
            <p className="text-xs text-slate-500">
              Tính điểm trung bình hệ 4 tối thiểu cần đạt trong số tín chỉ còn lại
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!useManualBase) {
              setManualCpa(summary.cpa4 !== null ? summary.cpa4.toFixed(2) : '0.00')
              setManualCredits(String(summary.cpaCredits))
            }
            setUseManualBase((v) => !v)
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {useManualBase ? 'Dùng tự động từ bảng điểm' : 'Nhập tay CPA hiện tại'}
        </button>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                CPA hiện tại (Hệ 4)
              </label>
              <input
                type="text"
                inputMode="decimal"
                disabled={!useManualBase}
                value={useManualBase ? manualCpa : summary.cpa4 !== null ? summary.cpa4.toFixed(2) : '0.00'}
                onChange={(e) => setManualCpa(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Số tín chỉ đã tính CPA
              </label>
              <input
                type="number"
                min="0"
                disabled={!useManualBase}
                value={useManualBase ? manualCredits : String(summary.cpaCredits)}
                onChange={(e) => setManualCredits(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                CPA mục tiêu (Hệ 4)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={targetCpaInput}
                onChange={(e) => setTargetCpaInput(e.target.value)}
                placeholder="VD: 3.20"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Số tín chỉ còn lại
              </label>
              <input
                type="number"
                min="1"
                value={remainingCreditsInput}
                onChange={(e) => setRemainingCreditsInput(e.target.value)}
                placeholder="VD: 30"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-[11px] font-medium text-slate-500">
              Chọn nhanh mục tiêu xếp loại:
            </span>
            <div className="flex flex-wrap gap-2">
              {TARGET_PRESETS.map((preset) => {
                const active = Math.abs(targetCpa - preset.value) < 0.001
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setTargetCpaInput(preset.value.toFixed(2))}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition tabular-nums ${
                      active
                        ? 'border-blue-300 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {preset.label} ({preset.value.toFixed(2)})
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div
          className={`flex flex-col justify-center rounded-xl border p-5 ${
            result.requiredGpa4 === null
              ? 'border-slate-200 bg-slate-50'
              : result.feasible
                ? 'border-emerald-200 bg-emerald-50/50'
                : 'border-rose-200 bg-rose-50/50'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-medium">
            {result.requiredGpa4 === null ? (
              <span className="text-slate-500">Kết quả dự kiến</span>
            ) : result.feasible ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span className="text-emerald-700">Mục tiêu khả thi</span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4 text-rose-600" />
                <span className="text-rose-700">Vượt ngưỡng tối đa 4.00</span>
              </>
            )}
          </div>

          <div className="mt-3 flex items-baseline gap-2 tabular-nums">
            <span
              className={`text-4xl font-semibold tracking-tight ${
                result.requiredGpa4 === null
                  ? 'text-slate-400'
                  : result.feasible
                    ? 'text-emerald-800'
                    : 'text-rose-700'
              }`}
            >
              {result.requiredGpa4 !== null ? result.requiredGpa4.toFixed(2) : '—'}
            </span>
            <span className="text-sm text-slate-500">/ 4.00</span>
          </div>

          {result.requiredGpa4 !== null && result.feasible && (
            <div className="mt-2">
              <span className="inline-flex rounded-md bg-white px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-200">
                Mức điểm chữ gợi ý: <strong className="ml-1">{result.suggestedLetter}</strong>
              </span>
            </div>
          )}

          <p className="mt-3 text-xs leading-relaxed text-slate-600">{result.message}</p>
        </div>
      </div>
    </div>
  )
}
