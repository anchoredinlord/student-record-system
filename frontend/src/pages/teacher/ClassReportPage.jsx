import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { RefreshCw, Globe, FileBarChart2, CheckCircle, AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/axios'
import Button from '../../components/ui/Button'
import Badge  from '../../components/ui/Badge'

export default function ClassReportPage() {
  const qc = useQueryClient()
  const [semesterId, setSemesterId] = useState('')

  // ── 1. Fetch own teacher profile via /teachers/me ──────────────────────────
  const { data: myProfile, isLoading: loadingProfile } = useQuery({
    queryKey: ['myTeacherProfile'],
    queryFn: () => api.get('/teachers/me').then(r => r.data.data),
  })

  // ── 2. Fetch semesters ─────────────────────────────────────────────────────
  const { data: semesters = [] } = useQuery({
    queryKey: ['semesters'],
    queryFn: () => api.get('/semesters').then(r => r.data.data),
  })

  // Auto-select current semester using useEffect (avoids onSuccess timing issue)
  useEffect(() => {
    if (semesters.length > 0 && !semesterId) {
      const current = semesters.find(s => s.is_current) || semesters[0]
      if (current) setSemesterId(String(current.id))
    }
  }, [semesters, semesterId])

  // ── 3. Fetch all classes and find homeroom class ───────────────────────────
  const { data: allClasses = [], isLoading: loadingClasses } = useQuery({
    queryKey: ['classes'],
    queryFn: () => api.get('/classes').then(r => r.data.data),
    enabled: !!myProfile?.id,
  })

  const myOwnClass = allClasses.find(c => c.homeroom_teacher_id === myProfile?.id)

  // ── 4. Fetch marks for this class/semester to show submission status ────────
  const {
    data: allMarks = [],
    isLoading: loadingMarks,
  } = useQuery({
    queryKey: ['classMarks', myOwnClass?.id, semesterId],
    queryFn: () =>
      api
        .get(`/marks/class/${myOwnClass.id}?semesterId=${semesterId}`)
        .then(r => r.data.data),
    enabled: !!myOwnClass?.id && !!semesterId && semesterId !== '',
  })

  // Build per-subject submission status from marks
  const subjectStatus = {}
  for (const mark of allMarks) {
    const key = mark.subject_code
    if (!subjectStatus[key]) {
      subjectStatus[key] = { subject: mark.subject, code: key, total: 0, submitted: 0 }
    }
    subjectStatus[key].total++
    if (mark.submitted) subjectStatus[key].submitted++
  }
  const subjectStatusList = Object.values(subjectStatus)
  const hasAnyMarks   = subjectStatusList.length > 0
  const allSubmitted  = hasAnyMarks && subjectStatusList.every(s => s.submitted === s.total && s.total > 0)
  const pendingCount  = subjectStatusList.filter(s => s.submitted < s.total).length

  // ── 5. Fetch the class report roster ──────────────────────────────────────
  const {
    data: report,
    isLoading: loadingReport,
    refetch,
  } = useQuery({
    queryKey: ['classReport', myOwnClass?.id, semesterId],
    queryFn: () =>
      api
        .get(`/reports/class/${myOwnClass.id}?semesterId=${semesterId}`)
        .then(r => r.data.data),
    enabled: !!myOwnClass?.id && !!semesterId && semesterId !== '',
  })

  // ── Mutations ──────────────────────────────────────────────────────────────
  const generateMutation = useMutation({
    mutationFn: () =>
      api.post('/reports/generate', {
        classId:    myOwnClass.id,
        semesterId: parseInt(semesterId),
      }),
    onSuccess: () => {
      toast.success('Report cards generated!')
      refetch()
      qc.invalidateQueries(['classMarks'])
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Generation failed'),
  })

  const publishMutation = useMutation({
    mutationFn: () =>
      api.post('/reports/publish', {
        classId:    myOwnClass.id,
        semesterId: parseInt(semesterId),
      }),
    onSuccess: () => {
      toast.success('Results published to students!')
      refetch()
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Publish failed'),
  })

  const ci       = report?.classInfo
  const subjects = report?.subjects ?? []
  const students = report?.students ?? []
  const isPublished = students.some(s => s.is_published)

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loadingProfile || loadingClasses) {
    return (
      <div className="py-20 text-center text-slate-400">
        <div className="animate-spin w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full mx-auto mb-3" />
        Loading your class…
      </div>
    )
  }

  // ── No homeroom class ──────────────────────────────────────────────────────
  if (!myOwnClass) {
    return (
      <div className="bg-white rounded-2xl p-10 text-center text-slate-400 shadow-sm border border-slate-100">
        <FileBarChart2 size={40} className="mx-auto mb-3 text-slate-300" />
        <p className="font-semibold text-slate-600">No homeroom class assigned</p>
        <p className="text-sm mt-2">
          You are not set as the homeroom teacher for any class yet.
          <br />Ask the admin to assign you as homeroom teacher for your class.
        </p>
        {myProfile && (
          <p className="text-xs text-slate-400 mt-3">
            Logged in as: {myProfile.full_name} ({myProfile.employee_code})
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-5">

      {/* ── Header ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Class Report</h1>
          <p className="text-slate-500 text-sm">
            Grade {myOwnClass.grade}{myOwnClass.section} — Your homeroom class
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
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

          <Button
            variant="secondary"
            onClick={() => generateMutation.mutate()}
            loading={generateMutation.isPending}
            disabled={!semesterId}
          >
            <RefreshCw size={15} /> Generate
          </Button>

          <Button
            onClick={() => publishMutation.mutate()}
            loading={publishMutation.isPending}
            disabled={!semesterId || students.length === 0}
          >
            <Globe size={15} />
            {isPublished ? 'Re-Publish' : 'Publish Results'}
          </Button>
        </div>
      </div>

      {/* ── Marks Submission Status Panel ── */}
      {semesterId && subjectStatusList.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-slate-700 text-sm flex items-center gap-2">
              {allSubmitted
                ? <CheckCircle size={16} className="text-green-500" />
                : <AlertTriangle size={16} className="text-amber-500" />
              }
              Marks Submission Status
            </h3>
            {allSubmitted
              ? <span className="text-xs text-green-600 font-semibold bg-green-50 px-2 py-1 rounded-full">All submitted — ready to generate</span>
              : <span className="text-xs text-amber-600 font-semibold bg-amber-50 px-2 py-1 rounded-full">{pendingCount} subject(s) pending</span>
            }
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {subjectStatusList.map(s => {
              const done = s.submitted === s.total && s.total > 0
              return (
                <div
                  key={s.code}
                  className={`rounded-xl p-3 border text-center ${
                    done
                      ? 'bg-green-50 border-green-200'
                      : 'bg-amber-50 border-amber-200'
                  }`}
                >
                  <p className={`text-xs font-bold ${done ? 'text-green-700' : 'text-amber-700'}`}>
                    {s.code}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{s.subject}</p>
                  <p className={`text-xs font-semibold mt-1 ${done ? 'text-green-600' : 'text-amber-600'}`}>
                    {done ? '✅ Submitted' : `${s.submitted}/${s.total} submitted`}
                  </p>
                </div>
              )
            })}
          </div>
          {!allSubmitted && (
            <p className="text-xs text-amber-600 mt-3 bg-amber-50 rounded-lg px-3 py-2">
              ⚠️ Generate is disabled until all subject teachers submit their marks.
              Ask pending teachers to go to <strong>Enter Marks → Submit Marks</strong>.
            </p>
          )}
        </div>
      )}

      {/* ── No marks entered yet — only show after loading completes ── */}
      {semesterId && !loadingMarks && !hasAnyMarks && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-700">
          ⚠️ No marks have been entered for Grade {myOwnClass.grade}{myOwnClass.section} yet.
          Subject teachers need to enter and submit marks before you can generate report cards.
        </div>
      )}

      {/* ── Published banner ── */}
      {isPublished && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-sm text-green-700 font-medium">
          ✅ Results are published — students can now view their report cards.
        </div>
      )}
      {students.length > 0 && !isPublished && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-700 font-medium">
          ⚠️ Report cards generated but not yet published. Students cannot see results yet.
          Click <strong>Publish Results</strong> when ready.
        </div>
      )}

      {/* ── Roster table ── */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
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

        {!semesterId ? (
          <div className="py-16 text-center text-slate-400">Select a semester above.</div>
        ) : loadingReport ? (
          <div className="py-16 text-center text-slate-400">Loading report…</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase sticky left-0 bg-slate-50">Student Name</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase">Sex</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase">ID</th>
                  {subjects.map(sub => (
                    <th key={sub.id} className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase" title={sub.name}>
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
                    <td className="px-4 py-3 font-medium text-slate-800 sticky left-0 bg-white">{s.student_name}</td>
                    <td className="px-4 py-3 text-slate-600">{s.gender}</td>
                    <td className="px-4 py-3 text-slate-500 font-mono text-xs">{s.student_id}</td>
                    {subjects.map(sub => {
                      const score  = s.subjects?.[sub.code]
                      const status = s.subject_statuses?.[sub.code]
                      return (
                        <td key={sub.id} className={`px-4 py-3 text-center font-medium ${
                          score == null ? 'text-slate-300' : status === 'PASS' ? 'text-slate-800' : 'text-red-500'
                        }`}>
                          {score ?? '—'}
                        </td>
                      )
                    })}
                    <td className="px-4 py-3 text-center font-bold text-slate-800">{s.total_score ?? '—'}</td>
                    <td className="px-4 py-3 text-center text-slate-600">{s.average_score ?? '—'}</td>
                    <td className="px-4 py-3 text-center font-bold text-indigo-600">{s.rank ?? '—'}</td>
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
                    <td colSpan={subjects.length + 7} className="py-12 text-center text-slate-400">
                      {allSubmitted
                        ? 'Click Generate to compute report cards.'
                        : 'Waiting for all subject teachers to submit marks.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 text-xs text-slate-500 grid grid-cols-2 gap-2">
          <div>☐ SUBJECT LEVEL TOTAL = 100 | PASS MARK = 50%</div>
          <div>☐ Scores in red = below pass mark for that subject.</div>
          <div>☐ OVERALL TOTAL = {subjects.length} × 100 = {subjects.length * 100}</div>
          <div>☐ Publish results to make them visible to students.</div>
        </div>
      </div>
    </div>
  )
}
