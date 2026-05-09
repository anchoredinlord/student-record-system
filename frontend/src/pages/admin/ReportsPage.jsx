import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { FileBarChart2, RefreshCw, Globe } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/axios'
import Button from '../../components/ui/Button'
import Badge  from '../../components/ui/Badge'

export default function ReportsPage() {
  const [classId, setClassId]     = useState(1)
  const [semesterId, setSemesterId] = useState(1)

  const { data: report, isLoading, refetch } = useQuery({
    queryKey: ['classReport', classId, semesterId],
    queryFn: () => api.get(`/reports/class/${classId}?semesterId=${semesterId}`).then(r => r.data.data),
    enabled: !!classId && !!semesterId,
  })

  const generateMutation = useMutation({
    mutationFn: () => api.post('/reports/generate', { classId, semesterId }),
    onSuccess: () => { toast.success('Report cards generated!'); refetch() },
    onError: (err) => toast.error(err.response?.data?.message || 'Generation failed'),
  })

  const publishMutation = useMutation({
    mutationFn: () => api.post('/reports/publish', { classId, semesterId }),
    onSuccess: () => { toast.success('Results published!'); refetch() },
    onError: (err) => toast.error(err.response?.data?.message || 'Publish failed'),
  })

  const ci = report?.classInfo

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Class Reports</h1>
          <p className="text-slate-500 text-sm">Generate and publish student result rosters</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => generateMutation.mutate()} loading={generateMutation.isPending}>
            <RefreshCw size={15} /> Generate
          </Button>
          <Button onClick={() => publishMutation.mutate()} loading={publishMutation.isPending}>
            <Globe size={15} /> Publish Results
          </Button>
        </div>
      </div>

      {/* Class Roster Table — matches the guideline sample exactly */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {/* Header block */}
        <div className="bg-indigo-700 text-white text-center py-4 px-6">
          <p className="font-bold text-lg">ABC HIGH SCHOOL STUDENT ROSTER</p>
          {ci && (
            <>
              <p className="text-indigo-200 text-sm">GRADE: {ci.grade}{ci.section}</p>
              <p className="text-indigo-200 text-sm">HOMEROOM TEACHER: {ci.homeroom_teacher?.toUpperCase()}</p>
              <p className="text-indigo-200 text-sm">ACADEMIC YEAR: {ci.year_label} | SEMESTER {ci.semester_number}</p>
            </>
          )}
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-slate-400">Loading report…</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase">Student Name</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase">Gender</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase">ID</th>
                  <th className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase">Maths</th>
                  <th className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase">Eng</th>
                  <th className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase">Bio</th>
                  <th className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase">Chem</th>
                  <th className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase">Phy</th>
                  <th className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase">Total</th>
                  <th className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase">Avg</th>
                  <th className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase">Rank</th>
                  <th className="px-4 py-3 text-center text-xs font-bold text-slate-600 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(report?.students ?? []).map((s, i) => (
                  <tr key={i} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-800">{s.student_name}</td>
                    <td className="px-4 py-3 text-slate-600">{s.gender}</td>
                    <td className="px-4 py-3 text-slate-500 font-mono text-xs">{s.student_id}</td>
                    <td className="px-4 py-3 text-center">{s.maths ?? '—'}</td>
                    <td className="px-4 py-3 text-center">{s.english ?? '—'}</td>
                    <td className="px-4 py-3 text-center">{s.biology ?? '—'}</td>
                    <td className="px-4 py-3 text-center">{s.chemistry ?? '—'}</td>
                    <td className="px-4 py-3 text-center">{s.physics ?? '—'}</td>
                    <td className="px-4 py-3 text-center font-semibold text-slate-800">{s.total}</td>
                    <td className="px-4 py-3 text-center text-slate-600">{s.average}</td>
                    <td className="px-4 py-3 text-center font-bold text-indigo-600">{s.rank}</td>
                    <td className="px-4 py-3 text-center">
                      <Badge label={s.status} variant={s.status === 'PASS' ? 'pass' : 'fail'} />
                    </td>
                  </tr>
                ))}
                {!report?.students?.length && (
                  <tr><td colSpan={12} className="py-12 text-center text-slate-400">
                    No report data. Click Generate to compute results.
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Notes footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 text-xs text-slate-500 grid grid-cols-2 gap-2">
          <div>☐ SUBJECT LEVEL TOTAL = 100</div>
          <div>☐ Teachers have subject based department.</div>
          <div>☐ OVERALL TOTAL = 500</div>
          <div>☐ The subject will be assigned for one teacher from the department.</div>
          <div>☐ PASS MARK = 50%</div>
          <div>☐ <strong>Homeroom Teacher:</strong> collects marks and prepares the student roster.</div>
        </div>
      </div>
    </div>
  )
}
