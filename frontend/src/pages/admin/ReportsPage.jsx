import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { FileBarChart2, RefreshCw, Globe, ChevronRight, LayoutGrid, List } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/axios'
import Button from '../../components/ui/Button'
import Badge  from '../../components/ui/Badge'

// ─── View modes ───────────────────────────────────────────────────────────────
// "overview"  → table of all classes (admin landing)
// "detail"    → full roster for one selected class

export default function ReportsPage() {
  const [view, setView]           = useState('overview')   // 'overview' | 'detail'
  const [selectedClass, setSelectedClass] = useState(null) // { id, name }
  const [semesterId, setSemesterId]       = useState('')

  // ── Fetch semesters for the selector ──────────────────────────────────────
  const { data: semesters = [] } = useQuery({
    queryKey: ['semesters'],
    queryFn: () => api.get('/semesters').then(r => r.data.data),
    onSuccess: (data) => {
      // Auto-select the current semester
      const current = data.find(s => s.is_current) || data[0]
      if (current && !semesterId) setSemesterId(String(current.id))
    },
  })

  // ── All-classes overview ───────────────────────────────────────────────────
  const {
    data: allClasses = [],
    isLoading: loadingOverview,
    refetch: refetchOverview,
  } = useQuery({
    queryKey: ['allClassReports', semesterId],
    queryFn: () =>
      api.get(`/reports/all-classes?semesterId=${semesterId}`).then(r => r.data.data),
    enabled: !!semesterId && view === 'overview',
  })

  // ── Per-class detail ───────────────────────────────────────────────────────
  const {
    data: report,
    isLoading: loadingDetail,
    refetch: refetchDetail,
  } = useQuery({
    queryKey: ['classReport', selectedClass?.id, semesterId],
    queryFn: () =>
      api
        .get(`/reports/class/${selectedClass.id}?semesterId=${semesterId}`)
        .then(r => r.data.data),
    enabled: !!selectedClass?.id && !!semesterId && view === 'detail',
  })

  const generateMutation = useMutation({
    mutationFn: () =>
      api.post('/reports/generate', { classId: selectedClass.id, semesterId: parseInt(semesterId) }),
    onSuccess: () => {
      toast.success('Report cards generated!')
      refetchDetail()
      refetchOverview()
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Generation failed'),
  })

  const fixMarksMutation = useMutation({
    mutationFn: () =>
      api.post('/reports/fix-marks-class', { classId: selectedClass.id, semesterId: parseInt(semesterId) }),
    onSuccess: (res) => {
      const n = res.data.data?.fixed ?? 0
      if (n > 0) {
        toast.success(`Fixed ${n} mark(s) with wrong class. Now click Generate.`)
      } else {
        toast.success('No mismatched marks found — data looks correct.')
      }
      refetchDetail()
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Fix failed'),
  })

  const publishMutation = useMutation({
    mutationFn: () =>
      api.post('/reports/publish', { classId: selectedClass.id, semesterId: parseInt(semesterId) }),
    onSuccess: () => {
      toast.success('Results published to students!')
      refetchDetail()
      refetchOverview()
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Publish failed'),
  })

  const openDetail = (cls) => {
    setSelectedClass({ id: cls.class_id, name: cls.class_name })
    setView('detail')
  }

  const ci       = report?.classInfo
  const subjects = report?.subjects ?? []   // [{ id, name, code, pass_mark }]
  const students = report?.students ?? []

  // ── Semester selector (shared) ─────────────────────────────────────────────
  const SemesterSelector = () => (
    <select
      value={semesterId}
      onChange={e => setSemesterId(e.target.value)}
      className="px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-700 bg-white outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
    >
      <option value="">Select semester…</option>
      {semesters.map(s => (
        <option key={s.id} value={s.id}>
          {s.year_label} — Semester {s.semester_number}
          {s.is_current ? ' (Current)' : ''}
        </option>
      ))}
    </select>
  )

  // ══════════════════════════════════════════════════════════════════════════
  // VIEW: OVERVIEW — all classes summary table
  // ══════════════════════════════════════════════════════════════════════════
  if (view === 'overview') {
    return (
      <div className="space-y-5">
        {/* Page header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Reports — All Classes</h1>
            <p className="text-slate-500 text-sm">
              Select a semester, then click a class to view its full roster.
            </p>
          </div>
          <SemesterSelector />
        </div>

        {/* Summary cards */}
        {!loadingOverview && allClasses.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <SummaryCard
              label="Total Classes"
              value={allClasses.length}
              color="indigo"
            />
            <SummaryCard
              label="Total Students"
              value={allClasses.reduce((s, c) => s + parseInt(c.total_students || 0), 0)}
              color="blue"
            />
            <SummaryCard
              label="Reports Generated"
              value={allClasses.filter(c => parseInt(c.reports_generated) > 0).length}
              color="amber"
            />
            <SummaryCard
              label="Published"
              value={allClasses.filter(c => c.is_published).length}
              color="green"
            />
          </div>
        )}

        {/* All-classes table */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="px-5 py-3 bg-indigo-700 text-white flex items-center gap-2">
            <LayoutGrid size={16} />
            <span className="font-semibold text-sm">Class Overview</span>
          </div>

          {loadingOverview ? (
            <div className="py-16 text-center text-slate-400">Loading classes…</div>
          ) : !semesterId ? (
            <div className="py-16 text-center text-slate-400">
              Please select a semester above.
            </div>
          ) : allClasses.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              No classes found for this semester.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase">Class</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase">Homeroom Teacher</th>
                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase">Students</th>
                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase">Reports</th>
                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase">Passed</th>
                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase">Failed</th>
                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase">Class Avg</th>
                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase">Published</th>
                    <th className="px-4 py-3 text-center text-xs font-bold text-slate-500 uppercase">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allClasses.map((cls) => {
                    const total    = parseInt(cls.total_students || 0)
                    const passed   = parseInt(cls.passed || 0)
                    const failed   = parseInt(cls.failed || 0)
                    const passRate = total > 0 ? Math.round((passed / total) * 100) : 0
                    return (
                      <tr
                        key={cls.class_id}
                        className="hover:bg-indigo-50 transition-colors cursor-pointer"
                        onClick={() => openDetail(cls)}
                      >
                        <td className="px-4 py-3 font-bold text-indigo-700">
                          Grade {cls.class_name}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {cls.homeroom_teacher || <span className="text-slate-300 italic">Not assigned</span>}
                        </td>
                        <td className="px-4 py-3 text-center font-semibold text-slate-700">{total}</td>
                        <td className="px-4 py-3 text-center">
                          {parseInt(cls.reports_generated) > 0
                            ? <span className="text-green-600 font-semibold">{cls.reports_generated}</span>
                            : <span className="text-slate-300">—</span>
                          }
                        </td>
                        <td className="px-4 py-3 text-center text-green-600 font-semibold">{passed || '—'}</td>
                        <td className="px-4 py-3 text-center text-red-500 font-semibold">{failed || '—'}</td>
                        <td className="px-4 py-3 text-center">
                          {cls.class_average
                            ? <span className={`font-semibold ${parseFloat(cls.class_average) >= 50 ? 'text-green-600' : 'text-red-500'}`}>
                                {cls.class_average}
                              </span>
                            : <span className="text-slate-300">—</span>
                          }
                        </td>
                        <td className="px-4 py-3 text-center">
                          {cls.is_published
                            ? <Badge label="Published" variant="pass" />
                            : <Badge label="Pending"   variant="fail" />
                          }
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={(e) => { e.stopPropagation(); openDetail(cls) }}
                            className="inline-flex items-center gap-1 text-xs text-indigo-600 font-semibold hover:underline"
                          >
                            View Roster <ChevronRight size={13} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    )
  }

  // ══════════════════════════════════════════════════════════════════════════
  // VIEW: DETAIL — full roster for one class
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setView('overview')}
            className="text-sm text-indigo-600 hover:underline flex items-center gap-1"
          >
            ← All Classes
          </button>
          <span className="text-slate-300">/</span>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Grade {selectedClass?.name} — Report Roster
            </h1>
            <p className="text-slate-500 text-sm">
              {ci
                ? `${ci.year_label} · Semester ${ci.semester_number} · Homeroom: ${ci.homeroom_teacher}`
                : 'Loading…'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <SemesterSelector />
          <Button
            variant="secondary"
            onClick={() => fixMarksMutation.mutate()}
            loading={fixMarksMutation.isPending}
            title="Fix marks saved with wrong class ID"
          >
            🔧 Fix Data
          </Button>
          <Button
            variant="secondary"
            onClick={() => generateMutation.mutate()}
            loading={generateMutation.isPending}
          >
            <RefreshCw size={15} /> Generate
          </Button>
          <Button
            onClick={() => publishMutation.mutate()}
            loading={publishMutation.isPending}
          >
            <Globe size={15} /> Publish Results
          </Button>
        </div>
      </div>

      {/* Roster table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {/* School header block */}
        <div className="bg-indigo-700 text-white text-center py-4 px-6">
          <p className="font-bold text-lg">ABC HIGH SCHOOL — STUDENT ROSTER</p>
          {ci && (
            <>
              <p className="text-indigo-200 text-sm">GRADE: {ci.grade}{ci.section}</p>
              <p className="text-indigo-200 text-sm">
                HOMEROOM TEACHER: {ci.homeroom_teacher?.toUpperCase()}
              </p>
              <p className="text-indigo-200 text-sm">
                ACADEMIC YEAR: {ci.year_label} | SEMESTER {ci.semester_number}
              </p>
            </>
          )}
        </div>

        {loadingDetail ? (
          <div className="py-16 text-center text-slate-400">Loading report…</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase sticky left-0 bg-slate-50">
                    Student Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase">Sex</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase">ID</th>
                  {/* Dynamic subject columns */}
                  {subjects.map(sub => (
                    <th
                      key={sub.id}
                      className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase"
                      title={sub.name}
                    >
                      {sub.code}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase">Total</th>
                  <th className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase">Avg</th>
                  <th className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase">Rank</th>
                  <th className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s, i) => (
                  <tr key={i} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-800 sticky left-0 bg-white">
                      {s.student_name}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{s.gender}</td>
                    <td className="px-4 py-3 text-slate-500 font-mono text-xs">{s.student_id}</td>
                    {/* Dynamic subject score cells */}
                    {subjects.map(sub => {
                      const score  = s.subjects?.[sub.code]
                      const status = s.subject_statuses?.[sub.code]
                      return (
                        <td
                          key={sub.id}
                          className={`px-4 py-3 text-center font-medium
                            ${score == null ? 'text-slate-300' :
                              status === 'PASS' ? 'text-slate-800' : 'text-red-500'}`}
                        >
                          {score ?? '—'}
                        </td>
                      )
                    })}
                    <td className="px-4 py-3 text-center font-bold text-slate-800">
                      {s.total_score ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-center text-slate-600">
                      {s.average_score ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-indigo-600">
                      {s.rank ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {s.status
                        ? <Badge label={s.status} variant={s.status === 'PASS' ? 'pass' : 'fail'} />
                        : <span className="text-slate-300 text-xs">Not generated</span>
                      }
                    </td>
                  </tr>
                ))}
                {!students.length && (
                  <tr>
                    <td
                      colSpan={subjects.length + 7}
                      className="py-12 text-center text-slate-400"
                    >
                      No report data yet. Click <strong>Generate</strong> to compute results.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer notes */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 text-xs text-slate-500 grid grid-cols-2 gap-2">
          <div>☐ SUBJECT LEVEL TOTAL = 100 &nbsp;|&nbsp; PASS MARK = 50%</div>
          <div>☐ Homeroom Teacher collects marks and prepares the student roster.</div>
          <div>☐ OVERALL TOTAL = {subjects.length} × 100 = {subjects.length * 100}</div>
          <div>☐ Scores in red = below pass mark for that subject.</div>
        </div>
      </div>
    </div>
  )
}

// ── Small helper component ─────────────────────────────────────────────────
function SummaryCard({ label, value, color }) {
  const colors = {
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    blue:   'bg-blue-50   text-blue-700   border-blue-100',
    green:  'bg-green-50  text-green-700  border-green-100',
    amber:  'bg-amber-50  text-amber-700  border-amber-100',
  }
  return (
    <div className={`rounded-xl border p-4 ${colors[color]}`}>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs mt-1 opacity-70">{label}</p>
    </div>
  )
}
