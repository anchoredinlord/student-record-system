import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../context/AuthContext'
import { Download, Printer } from 'lucide-react'
import api from '../../lib/axios'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'

export default function MyResultPage() {
  const { user } = useAuth()
  const studentId  = 1   // In production: fetched from /auth/me → student record
  const semesterId = 1

  const { data: result, isLoading } = useQuery({
    queryKey: ['studentResult', studentId, semesterId],
    queryFn: () => api.get(`/reports/student/${studentId}?semesterId=${semesterId}`).then(r => r.data.data),
  })

  const summary = result?.[0]
  const total   = result?.reduce((s, r) => s + parseFloat(r.score), 0) ?? 0
  const avg     = result?.length ? (total / result.length).toFixed(1) : 0

  const handlePrint = () => window.print()

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">My Result</h1>
          <p className="text-slate-500 text-sm">
            {summary ? `${summary.year_label} — Semester ${summary.semester_number}` : 'Loading…'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={handlePrint}><Printer size={15} /> Print</Button>
          <Button><Download size={15} /> Download PDF</Button>
        </div>
      </div>

      {/* Report Card */}
      <div id="report-card" className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="bg-indigo-700 text-white text-center py-5 px-6">
          <p className="font-bold text-lg">STUDENT ACADEMIC REPORT CARD</p>
          {summary && (
            <>
              <p className="text-indigo-200 text-sm mt-1">{summary.full_name} — {summary.student_id}</p>
              <p className="text-indigo-200 text-sm">Grade {summary.grade}{summary.section} | {summary.year_label} | Semester {summary.semester_number}</p>
            </>
          )}
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-slate-400">Loading your results…</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Subject</th>
                    <th className="px-5 py-3 text-center text-xs font-semibold text-slate-500 uppercase">Score</th>
                    <th className="px-5 py-3 text-center text-xs font-semibold text-slate-500 uppercase">Max</th>
                    <th className="px-5 py-3 text-center text-xs font-semibold text-slate-500 uppercase">Pass Mark</th>
                    <th className="px-5 py-3 text-center text-xs font-semibold text-slate-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(result ?? []).map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-medium text-slate-800">{r.subject}</td>
                      <td className="px-5 py-3 text-center font-bold text-indigo-600">{r.score}</td>
                      <td className="px-5 py-3 text-center text-slate-500">100</td>
                      <td className="px-5 py-3 text-center text-slate-500">{r.pass_mark}</td>
                      <td className="px-5 py-3 text-center">
                        <Badge label={r.subject_status} variant={r.subject_status === 'PASS' ? 'pass' : 'fail'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Summary footer */}
            <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex flex-wrap gap-6 text-sm">
              <div><span className="text-slate-500">Total: </span><span className="font-bold text-slate-800">{total} / 500</span></div>
              <div><span className="text-slate-500">Average: </span><span className="font-bold text-slate-800">{avg}</span></div>
              <div><span className="text-slate-500">Rank: </span><span className="font-bold text-indigo-600">{summary?.rank ?? '—'}</span></div>
              <div>
                <span className="text-slate-500">Overall: </span>
                <Badge label={summary?.status ?? '—'} variant={summary?.status === 'PASS' ? 'pass' : 'fail'} />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
