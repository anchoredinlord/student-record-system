import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../context/AuthContext'
import { PenLine, Users, CheckCircle, Clock, BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../../lib/axios'
import StatCard from '../../components/ui/StatCard'
import Button   from '../../components/ui/Button'
import Badge    from '../../components/ui/Badge'

export default function TeacherDashboard() {
  const { user } = useAuth()

  // Fetch teacher's own record
  const { data: teachers } = useQuery({
    queryKey: ['myTeacherProfile'],
    queryFn: () => api.get('/teachers?limit=100').then(r => r.data.data),
  })

  // Find current teacher in list
  const myRecord = teachers?.teachers?.find(t => t.email === user?.email)

  // Fetch subjects assigned to this teacher
  const { data: subjects } = useQuery({
    queryKey: ['mySubjects', myRecord?.id],
    queryFn: () => api.get(`/teachers/${myRecord.id}/subjects`).then(r => r.data.data),
    enabled: !!myRecord?.id,
  })

  const uniqueClasses = [...new Set((subjects ?? []).map(s => `${s.grade}${s.section}`))].length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Teacher Dashboard</h1>
        <p className="text-slate-500 text-sm">
          Welcome, {user?.fullName}.
          {myRecord?.department && <span className="ml-1 text-indigo-500">({myRecord.department} Dept.)</span>}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Assigned Subjects" value={myRecord?.subjects_count ?? '—'} icon={BookOpen}     color="indigo" />
        <StatCard label="Classes"           value={myRecord?.classes_count  ?? '—'} icon={Users}        color="blue" />
        <StatCard label="Employee Code"     value={myRecord?.employee_code  ?? '—'} icon={CheckCircle}  color="green" />
      </div>

      {/* Subject assignments */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
          <Clock size={18} className="text-amber-500" /> My Subject Assignments
        </h3>
        {!subjects?.length ? (
          <p className="text-slate-400 text-sm">No subjects assigned yet.</p>
        ) : (
          <div className="space-y-3">
            {subjects.map((s, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    {s.subject} — Grade {s.grade}{s.section}
                  </p>
                  <p className="text-xs text-slate-500">{s.year_label} · Semester {s.semester_number}</p>
                </div>
                <Link to="/teacher/marks-entry">
                  <Button size="sm"><PenLine size={13} /> Enter Marks</Button>
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
