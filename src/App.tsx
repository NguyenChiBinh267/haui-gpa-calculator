import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  BookOpen,
  ClipboardPaste,
  GraduationCap,
  Settings2,
  Target,
  Table2,
  Trash2,
} from 'lucide-react'
import { CourseForm } from './components/CourseForm'
import { GuidePanel } from './components/GuidePanel'
import { PasteModal } from './components/PasteModal'
import { ScaleSettingsModal } from './components/ScaleSettingsModal'
import { SemesterSection } from './components/SemesterSection'
import { SummaryCards } from './components/SummaryCards'
import { TargetCpaPanel } from './components/TargetCpaPanel'
import { calculateTranscriptSummary } from './domain/grading'
import { loadPersistedState, savePersistedState } from './domain/storage'
import type { CourseEntry, GradeScaleEntry, RetakeMode } from './domain/types'

export function App() {
  const [persisted] = useState(() => loadPersistedState())
  const [courses, setCourses] = useState<CourseEntry[]>(persisted.courses)
  const [scale, setScale] = useState<GradeScaleEntry[]>(persisted.scale)
  const [retakeMode, setRetakeMode] = useState<RetakeMode>(persisted.retakeMode)
  const [activeTab, setActiveTab] = useState<'transcript' | 'target' | 'guide'>('transcript')
  const [editingCourse, setEditingCourse] = useState<CourseEntry | null>(null)
  const [isPasteOpen, setIsPasteOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  useEffect(() => {
    savePersistedState({ courses, scale, retakeMode })
  }, [courses, scale, retakeMode])

  const summary = useMemo(
    () => calculateTranscriptSummary(courses, scale, retakeMode),
    [courses, scale, retakeMode]
  )
  const existingSemesters = useMemo(
    () => summary.semesters.map((s) => s.semester),
    [summary.semesters]
  )
  const defaultSemester = existingSemesters[existingSemesters.length - 1] ?? 'HK1 2024-2025'

  const handleSaveCourse = (course: CourseEntry) => {
    setCourses((prev) => {
      const idx = prev.findIndex((c) => c.id === course.id)
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = course
        return next
      }
      return [...prev, course]
    })
    setEditingCourse(null)
  }

  const handleImportCourses = (imported: CourseEntry[]) => {
    setCourses((prev) => [...prev, ...imported])
  }

  const handleDeleteCourse = (id: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== id))
    if (editingCourse?.id === id) setEditingCourse(null)
  }

  const handleToggleInclude = (id: string) => {
    setCourses((prev) =>
      prev.map((c) => (c.id === id ? { ...c, includeInGpa: !c.includeInGpa } : c))
    )
  }

  const handleDeleteSemester = (semester: string) => {
    if (!window.confirm(`Xóa toàn bộ các môn trong "${semester}"?`)) return
    setCourses((prev) => prev.filter((c) => (c.semester.trim() || 'Chưa phân kỳ') !== semester))
    if (editingCourse && (editingCourse.semester.trim() || 'Chưa phân kỳ') === semester) {
      setEditingCourse(null)
    }
  }

  const handleClearAll = () => {
    if (courses.length === 0) return
    if (!window.confirm('Xóa toàn bộ bảng điểm hiện tại? Thao tác này không thể hoàn tác.')) return
    setCourses([])
    setEditingCourse(null)
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-2xs">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold leading-tight text-slate-900">
                Tính GPA HaUI
              </h1>
              <p className="text-[11px] text-slate-500">
                Bảng điểm tín chỉ &amp; mục tiêu CPA · Lưu tự động trên trình duyệt
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                activeTab === 'guide'
                  ? 'border-blue-200 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Hướng dẫn</span>
            </button>
            <button
              type="button"
              onClick={() => setIsPasteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              Dán bảng điểm
            </button>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Thang điểm
            </button>
            {courses.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                title="Xóa toàn bộ bảng điểm"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Xóa hết</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        <SummaryCards summary={summary} />

        {summary.exceedsRetakeThreshold && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p className="leading-relaxed">
              <strong>Lưu ý xét hạng tốt nghiệp:</strong> Tỷ lệ tín chỉ học lại/cải thiện hiện là{' '}
              <strong className="tabular-nums">{summary.retakeRatioPercent}%</strong> (
              {summary.retakeCredits}/{summary.cpaCredits} TC). Theo Thông tư 08/2021/TT-BGDĐT,
              nếu tổng số tín chỉ phải học lại vượt quá <strong>5%</strong> tổng số tín chỉ của
              chương trình đào tạo, hạng tốt nghiệp loại Xuất sắc / Giỏi có thể bị giảm 1 bậc.
            </p>
          </div>
        )}

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab('transcript')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'transcript'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            Bảng điểm theo kỳ
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('target')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'target'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Target className="h-3.5 w-3.5" />
            Tính điểm mục tiêu
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'guide'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Hướng dẫn
          </button>
        </div>

        {activeTab === 'transcript' ? (
          <div className="space-y-4">
            <CourseForm
              key={editingCourse?.id ?? 'new-course'}
              defaultSemester={defaultSemester}
              existingSemesters={existingSemesters}
              editingCourse={editingCourse}
              onSubmit={handleSaveCourse}
              onCancelEdit={() => setEditingCourse(null)}
            />

            {summary.semesters.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <h2 className="mt-3 text-sm font-semibold text-slate-800">
                  Chưa có học phần nào trong bảng điểm
                </h2>
                <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
                  Nhập từng môn ở form phía trên, hoặc copy bảng điểm từ{' '}
                  <span className="font-medium text-slate-700">sv.haui.edu.vn</span> rồi dán vào để
                  tính GPA/CPA ngay.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPasteOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-blue-700"
                  >
                    <ClipboardPaste className="h-3.5 w-3.5" />
                    Dán bảng điểm từ sv.haui.edu.vn
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('guide')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                    Xem hướng dẫn sử dụng
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {summary.semesters.map((semesterSummary) => (
                  <SemesterSection
                    key={semesterSummary.semester}
                    summary={semesterSummary}
                    onEdit={(c) => {
                      setEditingCourse(c)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    onDelete={handleDeleteCourse}
                    onToggleInclude={handleToggleInclude}
                    onDeleteSemester={handleDeleteSemester}
                  />
                ))}
              </div>
            )}
          </div>
        ) : activeTab === 'target' ? (
          <TargetCpaPanel summary={summary} scale={scale} />
        ) : (
          <GuidePanel
            scale={scale}
            onOpenPaste={() => setIsPasteOpen(true)}
            onGoToTranscript={() => setActiveTab('transcript')}
            onGoToTarget={() => setActiveTab('target')}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}

        <footer className="border-t border-slate-200 pt-4 text-center text-[11px] text-slate-400">
          Dữ liệu được lưu cục bộ trên trình duyệt (localStorage), không gửi lên máy chủ nào. Quy
          đổi &amp; quy tắc mặc định khớp theo bảng điểm thực tế trên sv.haui.edu.vn (7.7 / 6.2 /
          4.7).
        </footer>
      </main>

      <PasteModal
        isOpen={isPasteOpen}
        defaultSemester={defaultSemester}
        onClose={() => setIsPasteOpen(false)}
        onImport={handleImportCourses}
      />

      <ScaleSettingsModal
        key={isSettingsOpen ? 'scale-open' : 'scale-closed'}
        isOpen={isSettingsOpen}
        scale={scale}
        retakeMode={retakeMode}
        onClose={() => setIsSettingsOpen(false)}
        onSave={(nextScale, nextRetakeMode) => {
          setScale(nextScale)
          setRetakeMode(nextRetakeMode)
        }}
      />
    </div>
  )
}

export default App
