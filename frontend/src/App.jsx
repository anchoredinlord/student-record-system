import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'

// Pages
import LoginPage      from './pages/LoginPage'
import AdminDashboard from './pages/admin/Dashboard'
import StudentsPage   from './pages/admin/StudentsPage'
import TeachersPage   from './pages/admin/TeachersPage'
import ClassesPage    from './pages/admin/ClassesPage'
import SubjectsPage   from './pages/admin/SubjectsPage'
import ReportsPage    from './pages/admin/ReportsPage'
import TeacherDashboard  from './pages/teacher/Dashboard'
import MarksEntryPage    from './pages/teacher/MarksEntryPage'
import ClassReportPage   from './pages/teacher/ClassReportPage'
import StudentDashboard from './pages/student/Dashboard'
import MyResultPage     from './pages/student/MyResultPage'
import AppLayout        from './components/layout/AppLayout'

function RequireAuth({ children, roles }) {
  const { user, isAuthenticated } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/login" replace />
  return children
}

function RoleHome() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />
  if (user.role === 'subject_teacher' || user.role === 'homeroom_teacher')
    return <Navigate to="/teacher/dashboard" replace />
  return <Navigate to="/student/dashboard" replace />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<RoleHome />} />

          {/* Admin */}
          <Route path="/admin" element={
            <RequireAuth roles={['admin']}>
              <AppLayout role="admin" />
            </RequireAuth>
          }>
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="students"  element={<StudentsPage />} />
            <Route path="teachers"  element={<TeachersPage />} />
            <Route path="classes"   element={<ClassesPage />} />
            <Route path="subjects"  element={<SubjectsPage />} />
            <Route path="reports"   element={<ReportsPage />} />
          </Route>

          {/* Teacher */}
          <Route path="/teacher" element={
            <RequireAuth roles={['subject_teacher', 'homeroom_teacher']}>
              <AppLayout role="teacher" />
            </RequireAuth>
          }>
            <Route path="dashboard"    element={<TeacherDashboard />} />
            <Route path="marks-entry"  element={<MarksEntryPage />} />
            <Route path="class-report" element={<ClassReportPage />} />
          </Route>

          {/* Student */}
          <Route path="/student" element={
            <RequireAuth roles={['student']}>
              <AppLayout role="student" />
            </RequireAuth>
          }>
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="result"    element={<MyResultPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
