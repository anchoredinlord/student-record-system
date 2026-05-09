import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../context/AuthContext'
import { ClipboardList, TrendingUp, Award, BookOpen, AlertCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts'
import api from '../../lib/axios'
import StatCard from '../../components/ui/StatCard'
import Button   from '../../components/ui/Button'
import Badge    from '../../components/ui/Badge'

export default function StudentDashboard() {
  const { user } = useAuth()
  const semesterId = 1

  // Fetch student's own marks
  const { data: marks, isLoading } = useQuery({
    queryKey: ['myMarks', semesterId],
    queryFn: async () => {
      // First get student id from students list
      const studRes = await api.get('/students?limit=100')
      const me = studRes.data.data.students?.find(s => s.email === user?.email)
      if (!me) return []
      const marksRes = await api.get(`/marks/student/${me.id}?semesterId=${semesterId}`)
      return marksRes.data.data
    },
  })

  const total   = marks?.reduce((s, m) => s + parseFloat(m.score), 0) ?? 0
  const avg     = marks?.length ? (total / marks.length).toFixed(1) : 0
  const allPass = marks?.every(m => m.subject_status === 'PASS')

  // Radar chart data
  const radarData = (marks ?? []).map(m => ({ subject: m.code, score: parseFloat(m.score) }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">My Dashboard</h1>
        <p className="text-slate-500 text-sm">Academic Year 2025/2026 — Semester I</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Subjects"    value={marks?.length ?? '—'} icon={BookOpen}      color="indigo" />
        <StatCard label="Total Score" value={total || '—'}         icon={TrendingUp}    color="green" />
        <StatCard label="Average"     value={avg || '—'}           icon={ClipboardList} color="blue" />
        <StatCard label="Status"      value={marks?.length ? (allPass ? 'PASS' : 'FAIL') : '—'} icon={Award} color={allPass ? 'green' : 'red'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subject score cards */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-700">Subject Scores</h3>
            <Link to="/student/result">
              <Button size="sm" variant="secondary">Full Report</Button>
            </Link>
          </div>
          {isLoading ? (
            <div className="py-8 text-center text-slate-400">Loading…</div>
          ) : (
            <div className="space-y-2">
              {(marks ?? []).map((m, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 w-16 shrink-0">{m.code}</span>
                  <div className="flex-1 bg-slate-100 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${parseFloat(m.score) >= m.pass_mark ? 'bg-indigo-500' : 'bg-red-400'}`}
                      style={{ width: `${m.score}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-slate-700 w-8 text-right">{m.score}</span>
                  <Badge label={m.subject_status} variant={m.subject_status === 'PASS' ? 'pass' : 'fail'} />
                </div>
              ))}
              {!marks?.length && <p className="text-slate-400 text-sm text-center py-4">No results published yet.</p>}
            </div>
          )}
        </div>

        {/* Radar chart */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <h3 className="font-semibold text-slate-700 mb-4">Performance Radar</h3>
          {radarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} />
                <Radar name="Score" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">
              <AlertCircle size={16} className="mr-2" /> No data yet
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
