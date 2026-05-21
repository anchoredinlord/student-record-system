import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Users, GraduationCap, BookOpen,
  School, FileBarChart2, PenLine, ClipboardList, LogOut
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import clsx from 'clsx'

const NAV = {
  admin: [
    { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/admin/students',  icon: GraduationCap,   label: 'Students' },
    { to: '/admin/teachers',  icon: Users,            label: 'Teachers' },
    { to: '/admin/classes',   icon: School,           label: 'Classes' },
    { to: '/admin/subjects',  icon: BookOpen,         label: 'Subjects' },
    { to: '/admin/reports',   icon: FileBarChart2,    label: 'Reports' },
  ],
  // Subject teachers see marks entry only.
  // Homeroom teachers also see Class Report — added dynamically below.
  teacher: [
    { to: '/teacher/dashboard',   icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/teacher/marks-entry', icon: PenLine,         label: 'Enter Marks' },
  ],
  homeroom_teacher: [
    { to: '/teacher/dashboard',    icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/teacher/marks-entry',  icon: PenLine,         label: 'Enter Marks' },
    { to: '/teacher/class-report', icon: FileBarChart2,   label: 'Class Report' },
  ],
  student: [
    { to: '/student/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/student/result',    icon: ClipboardList,   label: 'My Result' },
  ],
}

export default function Sidebar({ role }) {
  const { user, logout } = useAuth()

  // Use homeroom_teacher nav if the user has that role, otherwise fall back to teacher
  const navKey = user?.role === 'homeroom_teacher' ? 'homeroom_teacher' : role
  const links  = NAV[navKey] || []

  return (
    <aside className="w-64 bg-indigo-900 text-white flex flex-col shrink-0">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-indigo-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-500 flex items-center justify-center font-bold text-lg">S</div>
          <div>
            <p className="font-bold text-sm leading-tight">SARMS</p>
            <p className="text-indigo-300 text-xs">Academic System</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => clsx(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all',
              isActive
                ? 'bg-indigo-700 text-white'
                : 'text-indigo-200 hover:bg-indigo-800 hover:text-white'
            )}
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* User + Logout */}
      <div className="px-4 py-4 border-t border-indigo-800">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-sm font-bold">
            {user?.fullName?.[0] ?? '?'}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-medium truncate">{user?.fullName}</p>
            <p className="text-xs text-indigo-300 capitalize">{user?.role?.replace('_', ' ')}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-2 text-indigo-300 hover:text-white text-sm w-full px-2 py-1.5 rounded-lg hover:bg-indigo-800 transition-colors"
        >
          <LogOut size={16} /> Sign out
        </button>
      </div>
    </aside>
  )
}
