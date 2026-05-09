import { Bell } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export default function TopBar() {
  const { user } = useAuth()
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0">
      <p className="text-slate-600 text-sm">
        {greeting}, <span className="font-semibold text-slate-800">{user?.fullName}</span> 👋
      </p>
      <div className="flex items-center gap-3">
        <button className="relative p-2 rounded-lg hover:bg-slate-100 transition-colors">
          <Bell size={18} className="text-slate-500" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </button>
        <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm font-bold">
          {user?.fullName?.[0] ?? '?'}
        </div>
      </div>
    </header>
  )
}
