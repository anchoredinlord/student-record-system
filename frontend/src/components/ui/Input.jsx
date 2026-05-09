import clsx from 'clsx'

export default function Input({ label, error, className, ...props }) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-sm font-medium text-slate-700">{label}</label>}
      <input
        {...props}
        className={clsx(
          'w-full px-3 py-2 rounded-lg border text-sm outline-none transition-all',
          'placeholder:text-slate-400',
          error
            ? 'border-red-400 focus:ring-2 focus:ring-red-200'
            : 'border-slate-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100',
          className
        )}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  )
}
