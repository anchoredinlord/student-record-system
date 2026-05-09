import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { School, Plus, Users } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/axios'
import Button from '../../components/ui/Button'
import Modal  from '../../components/ui/Modal'
import Input  from '../../components/ui/Input'

export default function ClassesPage() {
  const qc = useQueryClient()
  const [modal, setModal] = useState(false)
  const [form, setForm]   = useState({ grade: '', section: '', academicYearId: 1, homeroomTeacherId: '' })

  const { data: classes, isLoading } = useQuery({
    queryKey: ['classes'],
    queryFn: () => api.get('/classes').then(r => r.data.data),
  })

  const { data: teachers } = useQuery({
    queryKey: ['teachersList'],
    queryFn: () => api.get('/teachers').then(r => r.data.data),
  })

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/classes', payload),
    onSuccess: () => {
      toast.success('Class created!')
      qc.invalidateQueries(['classes'])
      setModal(false)
      setForm({ grade: '', section: '', academicYearId: 1, homeroomTeacherId: '' })
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  })

  const gradeColors = ['bg-indigo-100 text-indigo-700', 'bg-blue-100 text-blue-700',
    'bg-teal-100 text-teal-700', 'bg-purple-100 text-purple-700']

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Classes</h1>
          <p className="text-slate-500 text-sm">Manage grade sections and homeroom assignments</p>
        </div>
        <Button onClick={() => setModal(true)}><Plus size={16} /> Add Class</Button>
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-slate-400">Loading classes…</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(classes ?? []).map((c, i) => (
            <div key={c.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg ${gradeColors[i % gradeColors.length]}`}>
                  {c.grade}{c.section}
                </div>
                <div>
                  <p className="font-bold text-slate-800">Grade {c.grade}{c.section}</p>
                  <p className="text-xs text-slate-400">{c.year_label}</p>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Homeroom</span>
                  <span className="font-medium text-slate-700 truncate max-w-[140px]">
                    {c.homeroom_teacher ?? <span className="text-amber-500 text-xs">Not assigned</span>}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 flex items-center gap-1"><Users size={13} /> Students</span>
                  <span className="font-semibold text-indigo-600">{c.student_count}</span>
                </div>
              </div>
            </div>
          ))}
          {!classes?.length && (
            <div className="col-span-3 py-16 text-center text-slate-400">No classes yet. Create one above.</div>
          )}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="Create Class">
        <form onSubmit={e => { e.preventDefault(); createMutation.mutate({ ...form, homeroomTeacherId: form.homeroomTeacherId || null }) }} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Grade"   value={form.grade}   onChange={e => setForm(f => ({ ...f, grade: e.target.value }))}   required placeholder="e.g. 9" />
            <Input label="Section" value={form.section} onChange={e => setForm(f => ({ ...f, section: e.target.value }))} required placeholder="e.g. A" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Homeroom Teacher</label>
            <select value={form.homeroomTeacherId} onChange={e => setForm(f => ({ ...f, homeroomTeacherId: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-indigo-400">
              <option value="">— Select teacher —</option>
              {(teachers?.teachers ?? []).map(t => (
                <option key={t.id} value={t.id}>{t.full_name} ({t.employee_code})</option>
              ))}
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1 justify-center" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" className="flex-1 justify-center" loading={createMutation.isPending}>Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
