import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../context/AuthContext'
import { PenLine, Users, CheckCircle, Clock, BookOpen, AlertCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../../lib/axios'
import StatCard from '../../components/ui/StatCard'
import Button   from '../../components/ui/Button'

export default function TeacherDashboard() {
  const { user } = useAuth()

  // ── Fetch this teacher's own profile directly via /teachers/me ─────────────
  // Works for subject_teacher AND homeroom_teacher — no admin permission needed
  const {
    data: myRecord,
    isLoading: loadingProfile,
    isError: profileError,
  } = useQuery({
    queryKey: ['myTeacherProfile'],
    queryFn: () => api.get('/teachers/me').then(r => r.data.data),
  })

  // ── Fetch this teacher's subject assignments ───────────────────────────────
  // Uses GET /teacher-subjects (no teacherId param = returns own assignments)
  const {
    data: subjects = [],
    isLoading: loadingSubjects,
  } = useQuery({
    queryKey: ['mySubjects', myRecord?.id],
    queryFn: () => api.get('/teacher-subjects').then(r => r.data.data),
    enabled: !!myRecord?.id,
  })

  const isLoading = loadingProfile || loadingSubjects

  return (
    <div className="space-y-6">

      {/* ── Page title ── */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Teacher Dashboard</h1>
        <p className="text-slate-500 text-sm">
          Welcome, {user?.fullName}.
          {myRecord?.department && (
            <span className="ml-1 text-indigo-500">({myRecord.department} Dept.)</span>
          )}
        </p>
      </div>

      {/* ── Profile error state ── */}
      {profileError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3 text-sm text-red-700">
          <AlertCircle size={18} className="shrink-0" />
          <span>
            Could not load your teacher profile. Make sure the admin has registered you as a teacher.
          </span>
        </div>
      )}

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Assigned Subjects"
          value={isLoading ? '…' : (myRecord?.subjects_count ?? 0)}
          icon={BookOpen}
          color="indigo"
        />
        <StatCard
          label="Classes"
          value={isLoading ? '…' : (myRecord?.classes_count ?? 0)}
          icon={Users}
          color="blue"
        />
        <StatCard
          label="Employee Code"
          value={isLoading ? '…' : (myRecord?.employee_code ?? '—')}
          icon={CheckCircle}
          color="green"
        />
      </div>

      {/* ── Subject assignments list ── */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
          <Clock size={18} className="text-amber-500" />
          My Subject Assignments
        </h3>

        {loadingSubjects ? (
          <div className="space-y-3">
            {[1, 2].map(i => (
              <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : subjects.length === 0 ? (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-700">
            <p className="font-medium">No subject assignments yet.</p>
            <p className="mt-1 text-amber-600">
              Ask the admin to assign you to a subject and class so you can start entering marks.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {subjects.map((s, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {/* Subject colour dot */}
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center shrink-0">
                    <BookOpen size={18} className="text-indigo-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {s.subject}
                      <span className="ml-2 text-xs font-normal text-slate-500">({s.code})</span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Grade {s.grade}{s.section}
                      &nbsp;·&nbsp;
                      {s.year_label} — Semester {s.semester_number}
                    </p>
                  </div>
                </div>

                {/* Direct link to marks entry — pre-selects this assignment */}
                <Link to="/teacher/marks-entry">
                  <Button size="sm">
                    <PenLine size={13} /> Enter Marks
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Quick tip ── */}
      {subjects.length > 0 && (
        <div className="bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3 text-sm text-indigo-700">
          <strong>Next step:</strong> Click <em>Enter Marks</em> next to a subject, enter scores for all students, then click <em>Submit Marks</em> to lock them for the homeroom teacher.
        </div>
      )}
    </div>
  )
}
