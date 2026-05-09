import clsx from 'clsx'

const variants = {
  pass:    'bg-green-100 text-green-700',
  fail:    'bg-red-100 text-red-700',
  active:  'bg-blue-100 text-blue-700',
  inactive:'bg-slate-100 text-slate-500',
  admin:   'bg-purple-100 text-purple-700',
  teacher: 'bg-indigo-100 text-indigo-700',
  student: 'bg-teal-100 text-teal-700',
}

export default function Badge({ label, variant = 'active' }) {
  return (
    <span className={clsx('px-2.5 py-0.5 rounded-full text-xs font-semibold', variants[variant] ?? variants.active)}>
      {label}
    </span>
  )
}
