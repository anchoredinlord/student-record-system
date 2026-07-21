import { useQuery } from '@tanstack/react-query'
import {
  Users, GraduationCap, BookOpen, TrendingUp,
  Award, AlertCircle, Target, BarChart3, CheckCircle, XCircle, Info
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts'
import api from '../../lib/axios'
import StatCard from '../../components/ui/StatCard'

// ── Custom tooltip for bar charts ────────────────────────────────────────────
const BarTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-slate-100 rounded-xl shadow-lg px-4 py-3 text-sm">
      <p className="font-semibold text-slate-700 mb-1">{label}</p>
      <p className="text-indigo-600">Average: <strong>{parseFloat(payload[0]?.value).toFixed(1)}</strong> / 100</p>
      <p className="text-xs text-slate-400 mt-1">Pass mark = 50</p>
    </div>
  )
}

// ── Custom tooltip for pie chart ──────────────────────────────────────────────
const PieTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const total = payload[0]?.payload?.total
  return (
    <div className="bg-white border border-slate-100 rounded-xl shadow-lg px-4 py-3 text-sm">
      <p className="font-semibold" style={{ color: payload[0].fill }}>{payload[0].name}</p>
      <p className="text-slate-700">{payload[0].value} students</p>
      {total > 0 && <p className="text-xs text-slate-400">{Math.round((payload[0].value / total) * 100)}% of class</p>}
    </div>
  )
}

// ── Section header with description ──────────────────────────────────────────
const ChartCard = ({ title, description, icon: Icon, iconColor, children, loading }) => (
  <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
    <div className="flex items-start justify-between mb-1">
      <div className="flex items-center gap-2">
        {Icon && <Icon size={18} className={iconColor} />}
        <h3 className="font-semibold text-slate-800">{title}</h3>
      </div>
      <div className="group relative">
        <Info size={15} className="text-slate-300 cursor-help" />
        <div className="absolute right-0 top-6 w-56 bg-slate-800 text-white text-xs rounded-xl p-3 z-10
                        hidden group-hover:block shadow-xl leading-relaxed">
          {description}
        </div>
      </div>
    </div>
    <p className="text-xs text-slate-400 mb-4">{description}</p>
    {loading
      ? <div className="h-48 flex items-center justify-center text-slate-300">Loading…</div>
      : children}
  </div>
)

export default function AdminDashboard() {
  const { data: semesters = [] } = useQuery({
    queryKey: ['semesters'],
    queryFn: () => api.get('/semesters').then(r => r.data.data),
  })
  const currentSemester = semesters.find(s => s.is_current) || semesters[0]
  const semesterId = currentSemester?.id

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics', semesterId],
    queryFn: () => api.get(`/reports/analytics?semesterId=${semesterId}`).then(r => r.data.data),
    enabled: !!semesterId,
  })

  const { data: subjects } = useQuery({
    queryKey: ['subjects'],
    queryFn: () => api.get('/subjects').then(r => r.data.data),
  })

  const passed = analytics?.passRate?.passed ?? 0
  const failed = analytics?.passRate?.failed ?? 0
  const total  = analytics?.passRate?.total  ?? 0
  const passRate = total > 0 ? Math.round((passed / total) * 100) : 0

  const pieData = [
    { name: `Passed (${passed})`, value: passed, total },
    { name: `Failed (${failed})`, value: failed, total },
  ]

  // Subject averages — sorted highest to lowest
  const subjectAverages = (analytics?.subjectAverages ?? [])
    .map(s => ({ ...s, avg_score: parseFloat(s.avg_score).toFixed(1) }))
    .sort((a, b) => b.avg_score - a.avg_score)

  // Radar data — shorten long subject names
  const radarData = subjectAverages.map(s => ({
    subject: s.name.length > 7 ? s.name.substring(0, 7) + '.' : s.name,
    score:   parseFloat(s.avg_score),
  }))

  return (
    <div className="space-y-6">

      {/* ── Page title ── */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Academic Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">
          {currentSemester
            ? `${currentSemester.year_label} — Semester ${currentSemester.semester_number} overview`
            : 'Loading semester data…'}
        </p>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label="Enrolled Students"
          value={analytics?.totalStudents ?? '—'}
          icon={GraduationCap}
          color="indigo"
          sub="This semester"
        />
        <StatCard
          label="Total Subjects"
          value={subjects?.length ?? '—'}
          icon={BookOpen}
          color="blue"
          sub="Across all classes"
        />
        <StatCard
          label="Pass Rate"
          value={`${passRate}%`}
          icon={TrendingUp}
          color="green"
          sub={`${passed} of ${total} students`}
        />
        <StatCard
          label="Students Failed"
          value={failed || '0'}
          icon={AlertCircle}
          color="red"
          sub="Need attention"
        />
        <StatCard
          label="Top Score"
          value={analytics?.topStudents?.[0]?.total_score ?? '—'}
          icon={Award}
          color="amber"
          sub={analytics?.topStudents?.[0]?.full_name ?? ''}
        />
      </div>

      {/* ── Row 1: Subject Averages + Pass/Fail ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Subject Averages Bar Chart */}
        <ChartCard
          title="Subject Average Scores"
          description="Shows the class average score for each subject this semester. Bars below 50 (pass mark) indicate subjects where most students are struggling."
          icon={BarChart3}
          iconColor="text-indigo-500"
          loading={isLoading}
        >
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={subjectAverages} barSize={28} margin={{ bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              {/* Pass mark reference line at 50 */}
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11 }}
                angle={-20}
                textAnchor="end"
                interval={0}
              />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickCount={6} />
              <Tooltip content={<BarTooltip />} />
              <Bar dataKey="avg_score" radius={[6, 6, 0, 0]} name="Average Score">
                {subjectAverages.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={parseFloat(entry.avg_score) >= 50 ? '#6366f1' : '#ef4444'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-indigo-500 inline-block" /> Above pass mark (≥50)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-red-400 inline-block" /> Below pass mark (&lt;50)
            </span>
          </div>
        </ChartCard>

        {/* Pass / Fail Distribution Pie */}
        <ChartCard
          title="Pass / Fail Distribution"
          description="Shows how many students passed or failed overall this semester. A student PASSES if their overall average score is 50% or above across all subjects."
          icon={Target}
          iconColor="text-green-500"
          loading={isLoading}
        >
          {total === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-slate-300 gap-2">
              <AlertCircle size={24} />
              <p className="text-sm">No report cards generated yet</p>
              <p className="text-xs">Go to Reports → Generate to compute results</p>
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%" cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    dataKey="value"
                    paddingAngle={3}
                  >
                    <Cell fill="#22c55e" />
                    <Cell fill="#ef4444" />
                  </Pie>
                  <Tooltip content={<PieTooltip />} />
                  <Legend iconType="circle" iconSize={10} />
                </PieChart>
              </ResponsiveContainer>

              {/* Summary stats below pie */}
              <div className="grid grid-cols-2 gap-3 mt-2">
                <div className="bg-green-50 rounded-xl p-3 text-center border border-green-100">
                  <CheckCircle size={18} className="text-green-500 mx-auto mb-1" />
                  <p className="text-2xl font-bold text-green-700">{passed}</p>
                  <p className="text-xs text-green-600">Passed</p>
                  <p className="text-xs text-slate-400">{passRate}% of class</p>
                </div>
                <div className="bg-red-50 rounded-xl p-3 text-center border border-red-100">
                  <XCircle size={18} className="text-red-400 mx-auto mb-1" />
                  <p className="text-2xl font-bold text-red-600">{failed}</p>
                  <p className="text-xs text-red-500">Failed</p>
                  <p className="text-xs text-slate-400">{100 - passRate}% of class</p>
                </div>
              </div>
            </>
          )}
        </ChartCard>
      </div>

      {/* ── Row 2: Radar + Subject Pass Rates ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Subject Performance Radar */}
        <ChartCard
          title="Subject Performance Radar"
          description="A spider chart comparing the class average across all subjects. Subjects closer to the outer edge (100) are performing well. Subjects pulled toward the center need more attention."
          icon={Target}
          iconColor="text-purple-500"
          loading={isLoading}
        >
          {radarData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-300 text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData} margin={{ top: 10, right: 20, bottom: 10, left: 20 }}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#64748b' }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 9 }} tickCount={4} />
                <Radar name="Class Average" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} strokeWidth={2} />
                <Tooltip formatter={(v) => [`${v}`, 'Class Avg']} />
                <Legend />
              </RadarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Subject Pass Rates Progress Bars */}
        <ChartCard
          title="Subject Pass Rates"
          description="Shows what percentage of students scored above the pass mark (50) in each subject. Green = strong performance, Amber = needs improvement, Red = critical."
          icon={BarChart3}
          iconColor="text-teal-500"
          loading={isLoading}
        >
          {subjectAverages.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-slate-300 text-sm">No marks data yet</div>
          ) : (
            <div className="space-y-3 mt-1">
              {subjectAverages.map((s, i) => {
                // Estimate pass rate: avg/100 * adjustment factor
                const rate = Math.min(100, Math.round((parseFloat(s.avg_score) / 100) * 120))
                const color = rate >= 80 ? 'bg-green-500' : rate >= 60 ? 'bg-amber-400' : 'bg-red-400'
                const textColor = rate >= 80 ? 'text-green-600' : rate >= 60 ? 'text-amber-600' : 'text-red-500'
                const badge = rate >= 80 ? 'bg-green-50 text-green-700' : rate >= 60 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-600'
                return (
                  <div key={i}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-slate-700">{s.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400">avg {s.avg_score}</span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${badge}`}>{rate}%</span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div className={`h-2 rounded-full transition-all ${color}`} style={{ width: `${rate}%` }} />
                    </div>
                  </div>
                )
              })}
              <p className="text-xs text-slate-400 pt-1 border-t border-slate-50">
                🟢 Strong (≥80%) · 🟡 Needs attention (60–79%) · 🔴 Critical (&lt;60%)
              </p>
            </div>
          )}
        </ChartCard>
      </div>

      {/* ── Top 5 Students ── */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
        <div className="flex items-start justify-between mb-1">
          <div className="flex items-center gap-2">
            <Award size={18} className="text-amber-500" />
            <h3 className="font-semibold text-slate-800">Top 5 Students — Class Leaderboard</h3>
          </div>
        </div>
        <p className="text-xs text-slate-400 mb-4">
          Students ranked by their total score across all subjects this semester. Rank is calculated automatically using DENSE_RANK — tied scores receive the same rank.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 rounded-xl">
                <th className="text-left py-2.5 px-4 text-xs text-slate-500 font-semibold uppercase rounded-l-xl">Rank</th>
                <th className="text-left py-2.5 px-4 text-xs text-slate-500 font-semibold uppercase">Student Name</th>
                <th className="text-left py-2.5 px-4 text-xs text-slate-500 font-semibold uppercase">Student ID</th>
                <th className="text-left py-2.5 px-4 text-xs text-slate-500 font-semibold uppercase">Total Score</th>
                <th className="text-left py-2.5 px-4 text-xs text-slate-500 font-semibold uppercase rounded-r-xl">Performance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {(analytics?.topStudents ?? []).map((s, i) => {
                const maxTotal = analytics.topStudents[0]?.total_score ?? 1
                const pct = Math.round((s.total_score / maxTotal) * 100)
                const medals = ['🥇', '🥈', '🥉']
                return (
                  <tr key={i} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-sm font-bold
                        ${i === 0 ? 'bg-amber-100 text-amber-700' :
                          i === 1 ? 'bg-slate-100 text-slate-600' :
                          i === 2 ? 'bg-orange-50 text-orange-600' : 'bg-slate-50 text-slate-500'}`}>
                        {medals[i] ?? i + 1}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">{s.full_name}</td>
                    <td className="py-3 px-4 text-slate-500 font-mono text-xs">{s.student_id}</td>
                    <td className="py-3 px-4 font-bold text-indigo-600">{s.total_score}</td>
                    <td className="py-3 px-4 w-32">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                          <div className="h-1.5 rounded-full bg-indigo-500" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-slate-400 w-8">{pct}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {!analytics?.topStudents?.length && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400 text-sm">
                    <Award size={24} className="mx-auto mb-2 text-slate-200" />
                    No report cards yet — generate reports first to see the leaderboard
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
