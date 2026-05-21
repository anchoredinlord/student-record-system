import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, Printer, AlertCircle } from 'lucide-react'
import api from '../../lib/axios'
import Badge  from '../../components/ui/Badge'
import Button from '../../components/ui/Button'

export default function MyResultPage() {
  const [semesterId, setSemesterId] = useState('')

  // ── 1. Fetch own student profile via /students/me ──────────────────────────
  // Works for student role — no admin permission needed
  const { data: myProfile, isLoading: loadingProfile } = useQuery({
    queryKey: ['myStudentProfile'],
    queryFn: () => api.get('/students/me').then(r => r.data.data),
  })

  // ── 2. Fetch all semesters for the selector ────────────────────────────────
  const { data: semesters = [] } = useQuery({
    queryKey: ['semesters'],
    queryFn: () => api.get('/semesters').then(r => r.data.data),
  })

  // Auto-select current semester using useEffect (avoids onSuccess timing bug)
  useEffect(() => {
    if (semesters.length > 0 && !semesterId) {
      const current = semesters.find(s => s.is_current) || semesters[0]
      if (current) setSemesterId(String(current.id))
    }
  }, [semesters, semesterId])

  const studentDbId = myProfile?.id

  // ── 3. Fetch the student's report card ────────────────────────────────────
  const { data: result, isLoading: loadingResult, error } = useQuery({
    queryKey: ['studentResult', studentDbId, semesterId],
    queryFn: () =>
      api
        .get(`/reports/student/${studentDbId}?semesterId=${semesterId}`)
        .then(r => r.data.data),
    enabled: !!studentDbId && !!semesterId && semesterId !== '',
    retry: false, // Don't retry on "Results not yet published" error
  })

  const summary  = result?.[0]
  const subjects = result?.length ?? 0
  const total    = result?.reduce((s, r) => s + parseFloat(r.score), 0) ?? 0
  const avg      = result?.length ? (total / result.length).toFixed(1) : 0

  const isLoading    = loadingProfile || loadingResult
  const notPublished = error?.response?.status === 400
  const noResults    = !isLoading && !notPublished && (!result || result.length === 0)

  const handlePrint = () => window.print()

  return (
    <div className="space-y-5">

      {/* ── Header ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">My Result</h1>
          <p className="text-slate-500 text-sm">
            {summary
              ? `${summary.year_label} — Semester ${summary.semester_number}`
              : myProfile
                ? `Grade ${myProfile.grade}${myProfile.section} · ${myProfile.year_label}`
                : 'Loading…'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Semester selector */}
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
          <Button variant="secondary" onClick={handlePrint}>
            <Printer size={15} /> Print
          </Button>
        </div>
      </div>

      {/* ── Not published notice ── */}
      {notPublished && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3 text-sm text-amber-700">
          <AlertCircle size={18} className="shrink-0" />
          <div>
            <p className="font-semibold">Results not yet published</p>
            <p className="mt-0.5">
              Your homeroom teacher has not published results for this semester yet.
              Check back later.
            </p>
          </div>
        </div>
      )}

      {/* ── No enrollment notice ── */}
      {!loadingProfile && !myProfile && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3 text-sm text-amber-700">
          <AlertCircle size={18} className="shrink-0" />
          <span>Your student profile is not set up. Contact the admin.</span>
        </div>
      )}

      {/* ── Report Card ── */}
      <div id="report-card" className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">

        {/* School header */}
        <div className="bg-indigo-700 text-white text-center py-5 px-6">
          <p className="font-bold text-lg tracking-wide">STUDENT ACADEMIC REPORT CARD</p>
          {(summary || myProfile) && (
            <>
              <p className="text-indigo-200 text-sm mt-1">
                {summary?.full_name ?? myProfile?.full_name}
                {' — '}
                {summary?.student_id ?? myProfile?.student_id}
              </p>
              <p className="text-indigo-200 text-sm">
                Grade {summary?.grade ?? myProfile?.grade}
                {summary?.section ?? myProfile?.section}
                {summary ? ` | ${summary.year_label} | Semester ${summary.semester_number}` : ''}
              </p>
            </>
          )}
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="py-16 text-center text-slate-400">
            <div className="animate-spin w-8 h-8 border-2 border-indigo-400 border-t-transparent rounded-full mx-auto mb-3" />
            Loading your results…
          </div>
        )}

        {/* No results yet (published but empty — shouldn't happen normally) */}
        {noResults && !notPublished && (
          <div className="py-16 text-center text-slate-400">
            <AlertCircle size={32} className="mx-auto mb-3 text-slate-300" />
            <p>No results found for this semester.</p>
          </div>
        )}

        {/* Results table */}
        {!isLoading && result && result.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-5 py-3 text-left   text-xs font-semibold text-slate-500 uppercase">Subject</th>
                    <th className="px-5 py-3 text-center text-xs font-semibold text-slate-500 uppercase">Score</th>
                    <th className="px-5 py-3 text-center text-xs font-semibold text-slate-500 uppercase">Out of</th>
                    <th className="px-5 py-3 text-center text-xs font-semibold text-slate-500 uppercase">Pass Mark</th>
                    <th className="px-5 py-3 text-center text-xs font-semibold text-slate-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3 font-medium text-slate-800">{r.subject}</td>
                      <td className={`px-5 py-3 text-center font-bold ${
                        parseFloat(r.score) >= r.pass_mark ? 'text-indigo-600' : 'text-red-500'
                      }`}>
                        {r.score}
                      </td>
                      <td className="px-5 py-3 text-center text-slate-400">100</td>
                      <td className="px-5 py-3 text-center text-slate-400">{r.pass_mark}</td>
                      <td className="px-5 py-3 text-center">
                        <Badge
                          label={r.subject_status}
                          variant={r.subject_status === 'PASS' ? 'pass' : 'fail'}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Summary footer */}
            <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex flex-wrap gap-6 text-sm">
              <div>
                <span className="text-slate-500">Subjects: </span>
                <span className="font-bold text-slate-800">{subjects}</span>
              </div>
              <div>
                <span className="text-slate-500">Total: </span>
                <span className="font-bold text-slate-800">
                  {total} / {subjects * 100}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Average: </span>
                <span className="font-bold text-slate-800">{avg}</span>
              </div>
              <div>
                <span className="text-slate-500">Rank: </span>
                <span className="font-bold text-indigo-600">{summary?.rank ?? '—'}</span>
              </div>
              <div>
                <span className="text-slate-500">Overall: </span>
                <Badge
                  label={summary?.status ?? '—'}
                  variant={summary?.status === 'PASS' ? 'pass' : 'fail'}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
