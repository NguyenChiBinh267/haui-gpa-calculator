import { useState } from 'react'
import {
  BookOpen,
  Check,
  ClipboardPaste,
  Copy,
  HelpCircle,
  PlusCircle,
  Settings2,
  Target,
} from 'lucide-react'
import type { GradeScaleEntry } from '../domain/types'

interface GuidePanelProps {
  scale: GradeScaleEntry[]
  onOpenPaste: () => void
  onGoToTranscript: () => void
  onGoToTarget: () => void
  onOpenSettings: () => void
}

const SAMPLE_TSV = [
  'STT\tMã HP\tHọc phần\tSố tín chỉ\tĐiểm 10\tĐiểm chữ',
  '1\tMA1001\tMôn học mẫu 1\t3\t8.5\tA',
  '2\tIT1001\tMôn học mẫu 2\t3\t7.7\tB+',
  '3\tFL1001\tTiếng Anh cơ bản (mẫu)\t5\t6.5\tC+',
  '4\tDC1001\tGiáo dục quốc phòng (mẫu)\t2\t8.0\t',
].join('\n')

const FAQ_ITEMS = [
  {
    q: 'Dữ liệu bảng điểm có bị mất khi tải lại trang không?',
    a: 'Không. Toàn bộ bảng điểm và cài đặt thang điểm được tự động lưu trong trình duyệt (localStorage) trên máy bạn. Chỉ mất khi bạn bấm "Xóa hết" hoặc xóa dữ liệu trình duyệt.',
  },
  {
    q: 'Tại sao một số môn bị gạch ngang kèm nhãn "Không tính CPA"?',
    a: 'Đó là môn học lại / cải thiện (trùng Mã HP hoặc Tên môn). Mặc định web lấy lần học gần nhất để khớp với số liệu trên sv.haui.edu.vn — bạn có thể đổi sang "Lấy điểm cao nhất" trong nút "Thang điểm".',
  },
  {
    q: 'Những môn nào mặc định không tính vào CPA tích lũy?',
    a: 'Các học phần Tiếng Anh (mã FL*) và GDQP-AN (mã DC*, QP*) mặc định được bỏ chọn cột "Tính GPA" để khớp với Tổng số tín chỉ tích lũy trên sv.haui.edu.vn. Bạn vẫn có thể bật/tắt thủ công từng môn bất cứ lúc nào.',
  },
  {
    q: 'Khóa mình dùng Thông tư 08 (B+ từ 8.0, C+ từ 6.5) thì chỉnh ở đâu?',
    a: 'Bấm nút "Thang điểm" ở góc trên bên phải, sau đó chọn preset "TT08 (8.0 / 6.5 / 5.0)" hoặc tự chỉnh từng ngưỡng điểm.',
  },
  {
    q: 'Dữ liệu của mình có bị gửi lên mạng không?',
    a: 'Không. Web chạy hoàn toàn trên máy bạn, không có máy chủ và không gửi thông tin cá nhân hay điểm số đi đâu.',
  },
]

export function GuidePanel({
  scale,
  onOpenPaste,
  onGoToTranscript,
  onGoToTarget,
  onOpenSettings,
}: GuidePanelProps) {
  const [copied, setCopied] = useState(false)

  const handleCopySample = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_TSV)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Quick start */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <BookOpen className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Bắt đầu nhanh trong 3 bước</h2>
            <p className="text-xs text-slate-500">
              Lần đầu vào web? Làm theo thứ tự dưới đây là xong ngay trong 1 phút.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                1
              </span>
              <h3 className="text-xs font-semibold text-slate-900">Đưa bảng điểm vào web</h3>
            </div>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600">
              Cách nhanh nhất là <strong>Dán bảng điểm</strong> copy trực tiếp từ{' '}
              <code className="rounded bg-white px-1 py-0.5 text-[11px] ring-1 ring-slate-200">
                sv.haui.edu.vn
              </code>
              . Nếu ít môn hoặc chưa có bảng điểm, bạn có thể nhập tay từng môn.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenPaste}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-medium text-white transition hover:bg-blue-700"
              >
                <ClipboardPaste className="h-3 w-3" />
                Dán bảng điểm
              </button>
            </div>
          </div>

          <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                2
              </span>
              <h3 className="text-xs font-semibold text-slate-900">Kiểm tra &amp; chỉnh môn học</h3>
            </div>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600">
              Xem lại danh sách môn theo từng học kỳ. App tự bỏ tick{' '}
              <strong>Tính GPA</strong> cho môn Tiếng Anh (<code>FL*</code>) / GDQP-AN (
              <code>DC*</code>) và tự nhóm môn học lại / cải thiện để khớp với{' '}
              <code>sv.haui.edu.vn</code>.
            </p>
            <div className="mt-3">
              <button
                type="button"
                onClick={onGoToTranscript}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <PlusCircle className="h-3 w-3 text-blue-600" />
                Về Bảng điểm theo kỳ
              </button>
            </div>
          </div>

          <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                3
              </span>
              <h3 className="text-xs font-semibold text-slate-900">Xem CPA &amp; đặt mục tiêu</h3>
            </div>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600">
              4 thẻ trên cùng tự cập nhật <strong>CPA hệ 4, hệ 10, tín chỉ tích lũy</strong> và{' '}
              <strong>tín chỉ nợ</strong>. Chuyển sang tab <strong>Tính điểm mục tiêu</strong> để
              biết cần đạt tối thiểu bao nhiêu để lên Khá / Giỏi / Xuất sắc.
            </p>
            <div className="mt-3">
              <button
                type="button"
                onClick={onGoToTarget}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <Target className="h-3 w-3 text-emerald-600" />
                Mở Tính điểm mục tiêu
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* How to paste from sv.haui.edu.vn */}
      <section className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h3 className="text-sm font-semibold text-slate-900">
            Cách dán bảng điểm từ sv.haui.edu.vn
          </h3>
          <ol className="mt-3 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-slate-600">
            <li>
              Đăng nhập cổng sinh viên <strong className="text-slate-800">sv.haui.edu.vn</strong> và
              mở mục <strong className="text-slate-800">Kết quả học tập / Bảng điểm</strong>.
            </li>
            <li>
              Dùng chuột bôi đen các dòng trong bảng (có thể bao gồm cả dòng tiêu đề cột), rồi nhấn{' '}
              <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                Ctrl + C
              </kbd>
              .
            </li>
            <li>
              Quay lại web này, bấm nút <strong className="text-slate-800">Dán bảng điểm</strong> ở
              góc trên và nhấn{' '}
              <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                Ctrl + V
              </kbd>
              .
            </li>
            <li>
              Kiểm tra bước <strong>Ánh xạ cột</strong>: nếu app nhận diện nhầm cột nào (ví dụ lẫn
              giữa điểm hệ 10 và hệ 4), chỉ cần chọn lại ở menu thả xuống trên đầu mỗi cột.
            </li>
            <li>
              Xem danh sách môn hợp lệ ở Bước 2 rồi bấm <strong className="text-slate-800">Nhập môn học</strong>.
            </li>
          </ol>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-600">
                Ví dụ định dạng copy từ bảng HTML (Tab-separated):
              </span>
              <button
                type="button"
                onClick={handleCopySample}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    Đã copy!
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy mẫu thử
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-slate-700">
              {SAMPLE_TSV}
            </pre>
          </div>
        </div>

        {/* Grading scale reference */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Thang điểm quy đổi hiện tại</h3>
              <p className="text-[11px] text-slate-500">Đang áp dụng để tính toán trên web</p>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Settings2 className="h-3 w-3" />
              Chỉnh sửa
            </button>
          </div>

          <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">Chữ</th>
                  <th className="px-3 py-2 font-medium">Hệ 10 tối thiểu</th>
                  <th className="px-3 py-2 font-medium">Hệ 4</th>
                  <th className="px-3 py-2 font-medium">Loại</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {scale.map((entry) => (
                  <tr key={entry.letter} className="bg-white">
                    <td className="px-3 py-1.5 font-semibold text-slate-900">{entry.letter}</td>
                    <td className="px-3 py-1.5 text-slate-600">
                      {entry.letter === 'F' ? '< mức D' : `≥ ${entry.minScore10.toFixed(1)}`}
                    </td>
                    <td className="px-3 py-1.5 font-medium text-slate-800">
                      {entry.score4.toFixed(1)}
                    </td>
                    <td className="px-3 py-1.5 text-slate-500">{entry.label}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-600">
            <strong>Công thức:</strong> CPA = Σ(Điểm hệ 4 × Số tín chỉ) / Σ(Số tín chỉ tính điểm).
            Điểm hệ 10 được làm tròn đến <strong>1 chữ số thập phân</strong> trước khi quy đổi.
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <HelpCircle className="h-4 w-4 text-slate-500" />
          <h3 className="text-sm font-semibold text-slate-900">Câu hỏi thường gặp</h3>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {FAQ_ITEMS.map((item) => (
            <div key={item.q} className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
              <h4 className="text-xs font-semibold text-slate-800">{item.q}</h4>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
