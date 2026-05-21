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

  // ── Step 1: Fetch own student profile (id, class, current semester) ────────
  // Uses GET /students/me — works for student role, no admin permission needed
  const { data: myProfile, isLoading: loadingProfile } = useQuery({
    queryKey: ['myStudentProfile'],
    queryFn: () => api.get('/students/me').then(r => r.data.data),
  })

  // Use the current semester from the student's own enrollment
  const semesterId = myProfile?.semester_id
  const studentDbId = myProfile?.id

  // ── Step 2: Fetch own marks for the current semester ───────────────────────
  const { data: marks, isLoading: loadingMarks } = useQuery({
    queryKey: ['myMarks', studentDbId, semesterId],
    queryFn: () =>
      api
        .get(`/marks/student/${studentDbId}?semesterId=${semesterId}`)
        .then(r => r.data.data),
    enabled: !!studentDbId && !!semesterId,
  })

  const isLoading = loadingProfile || loadingMarks

  const total   = marks?.reduce((s, m) => s + parseFloat(m.score), 0) ?? 0
  const avg     = marks?.length ? (total / marks.length).toFixed(1) : 0
  const allPass = marks?.length > 0 && marks.every(m => m.subject_status === 'PASS')

  // Radar chart data
  const radarData = (marks ?? []).map(m => ({
    subject: m.code,
    score:   parseFloat(m.score),
  }))

  return (
    <div className="space-y-6">

      {/* ── Page title ── */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">My Dashboard</h1>
        <p className="text-slate-500 text-sm">
          {myProfile
            ? `Grade ${myProfile.grade}${myProfile.section} · ${myProfile.year_label} — Semester ${myProfile.semester_number}`
            : 'Loading…'}
        </p>
      </div>

      {/* ── No profile warning ── */}
      {!loadingProfile && !myProfile && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3 text-sm text-amber-700">
          <AlertCircle size={18} className="shrink-0" />
          <span>
            Your student profile is not set up yet. Contact the admin to complete your registration.
          </span>
        </div>
      )}

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Subjects"
          value={isLoading ? '…' : (marks?.length ?? '—')}
          icon={BookOpen}
          color="indigo"
        />
        <StatCard
          label="Total Score"
          value={isLoading ? '…' : (total || '—')}
          icon={TrendingUp}
          color="green"
        />
        <StatCard
          label="Average"
          value={isLoading ? '…' : (avg || '—')}
          icon={ClipboardList}
          color="blue"
        />
        <StatCard
          label="Status"
          value={isLoading ? '…' : (marks?.length ? (allPass ? 'PASS' : 'FAIL') : '—')}
          icon={Award}
          color={allPass ? 'green' : 'red'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* ── Subject score bars ── */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-700">Subject Scores</h3>
            <Link to="/student/result">
              <Button size="sm" variant="secondary">Full Report</Button>
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-8 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : marks?.length === 0 || !marks ? (
            <div className="py-8 text-center text-slate-400 text-sm">
              <AlertCircle size={20} className="mx-auto mb-2 text-slate-300" />
              {semesterId
                ? 'No results published yet. Check back after your homeroom teacher publishes results.'
                : 'You are not enrolled in any class yet.'}
            </div>
          ) : (
            <div className="space-y-3">
              {marks.map((m, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 w-16 shrink-0 font-mono">{m.code}</span>
                  <div className="flex-1 bg-slate-100 rounded-full h-2.5">
                    <div
                      className={`h-2.5 rounded-full transition-all ${
                        parseFloat(m.score) >= m.pass_mark ? 'bg-indigo-500' : 'bg-red-400'
                      }`}
                      style={{ width: `${m.score}%` }}
                    />
                  </div>
                  <span className="text-sm font-bold text-slate-700 w-8 text-right">
                    {m.score}
                  </span>
                  <Badge
                    label={m.subject_status}
                    variant={m.subject_status === 'PASS' ? 'pass' : 'fail'}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Performance radar ── */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <h3 className="font-semibold text-slate-700 mb-4">Performance Radar</h3>
          {radarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} />
                <Radar
                  name="Score"
                  dataKey="score"
                  stroke="#6366f1"
                  fill="#6366f1"
                  fillOpacity={0.25}
                />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex flex-col items-center justify-center text-slate-400 text-sm gap-2">
              <AlertCircle size={24} className="text-slate-300" />
              <span>No data yet — results will appear here once published</span>
            </div>
          )}
        </div>
      </div>

      {/* ── Quick info card ── */}
      {myProfile && (
        <div className="bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3 text-sm text-indigo-700 flex flex-wrap gap-4">
          <span><strong>Student ID:</strong> {myProfile.student_id}</span>
          <span><strong>Class:</strong> Grade {myProfile.grade}{myProfile.section}</span>
          <span><strong>Academic Year:</strong> {myProfile.year_label}</span>
          <span><strong>Semester:</strong> {myProfile.semester_number}</span>
        </div>
      )}
    </div>
  )
}
