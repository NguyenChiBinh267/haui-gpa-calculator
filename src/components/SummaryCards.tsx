import type { AcademicStanding, TranscriptSummary } from '../domain/types'

interface SummaryCardsProps {
  summary: TranscriptSummary
}

function standingBadgeClass(standing: AcademicStanding): string {
  switch (standing) {
    case 'Xuất sắc':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-200'
    case 'Giỏi':
      return 'bg-blue-50 text-blue-700 ring-blue-200'
    case 'Khá':
      return 'bg-sky-50 text-sky-700 ring-sky-200'
    case 'Trung bình':
      return 'bg-amber-50 text-amber-700 ring-amber-200'
    case 'Yếu':
      return 'bg-rose-50 text-rose-700 ring-rose-200'
    default:
      return 'bg-slate-100 text-slate-600 ring-slate-200'
  }
}

export function SummaryCards({ summary }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">CPA tích lũy (Hệ 4)</span>
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${standingBadgeClass(summary.standing)}`}
          >
            {summary.standing}
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
          <span className="text-2xl font-semibold tracking-tight text-slate-900">
            {summary.cpa4 !== null ? summary.cpa4.toFixed(2) : '—'}
          </span>
          <span className="text-xs text-slate-400">/ 4.00</span>
        </div>
        <p className="mt-1 text-xs text-slate-500 tabular-nums">
          Tính trên {summary.cpaCredits} tín chỉ
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <span className="text-xs font-medium text-slate-500">CPA tích lũy (Hệ 10)</span>
        <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
          <span className="text-2xl font-semibold tracking-tight text-slate-900">
            {summary.cpa10 !== null ? summary.cpa10.toFixed(2) : '—'}
          </span>
          <span className="text-xs text-slate-400">/ 10.00</span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          {summary.cpa10 === null && summary.cpa4 !== null
            ? 'Chỉ có điểm chữ'
            : 'Theo điểm hệ 10 đã nhập'}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <span className="text-xs font-medium text-slate-500">Tín chỉ tích lũy</span>
        <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
          <span className="text-2xl font-semibold tracking-tight text-slate-900">
            {summary.accumulatedCredits}
          </span>
          <span className="text-xs text-slate-400">TC đạt</span>
        </div>
        <p className="mt-1 text-xs text-slate-500 tabular-nums">
          {summary.excludedCredits > 0
            ? `Đã loại trừ ${summary.excludedCredits} TC (FL / GDQP-AN)`
            : 'Không gồm Tiếng Anh FL / GDQP-AN'}
        </p>
      </div>

      <div
        className={`rounded-xl border p-4 shadow-2xs ${
          summary.debtCredits > 0
            ? 'border-rose-200 bg-rose-50/40'
            : 'border-slate-200 bg-white'
        }`}
      >
        <span className="text-xs font-medium text-slate-500">Tín chỉ nợ (Điểm F)</span>
        <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
          <span
            className={`text-2xl font-semibold tracking-tight ${
              summary.debtCredits > 0 ? 'text-rose-700' : 'text-slate-900'
            }`}
          >
            {summary.debtCredits}
          </span>
          <span className="text-xs text-slate-400">TC</span>
        </div>
        <p className="mt-1 text-xs text-slate-500 tabular-nums">
          {summary.retakeCredits > 0
            ? `Học lại / cải thiện: ${summary.retakeCredits} TC (${summary.retakeRatioPercent}%)`
            : 'Không có môn nợ'}
        </p>
      </div>
    </div>
  )
}
