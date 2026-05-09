import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Plus, Pencil, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/axios'
import Button from '../../components/ui/Button'
import Modal  from '../../components/ui/Modal'
import Input  from '../../components/ui/Input'

const SUBJECT_COLORS = [
  'bg-indigo-50 text-indigo-600 border-indigo-100',
  'bg-blue-50 text-blue-600 border-blue-100',
  'bg-teal-50 text-teal-600 border-teal-100',
  'bg-purple-50 text-purple-600 border-purple-100',
  'bg-amber-50 text-amber-600 border-amber-100',
  'bg-rose-50 text-rose-600 border-rose-100',
  'bg-emerald-50 text-emerald-600 border-emerald-100',
  'bg-cyan-50 text-cyan-600 border-cyan-100',
  'bg-orange-50 text-orange-600 border-orange-100',
  'bg-pink-50 text-pink-600 border-pink-100',
]

const SUBJECT_CATEGORIES = {
  'Mathematics': 'STEM',
  'Physics': 'STEM',
  'Chemistry': 'STEM',
  'Biology': 'STEM',
  'English': 'Language',
  'History': 'Social Science',
  'Geography': 'Social Science',
  'Civics': 'Social Science',
  'Economics': 'Social Science',
  'Sociology': 'Social Science',
}

export default function SubjectsPage() {
  const qc = useQueryClient()
  const [modal, setModal]   = useState(false)
  const [editRow, setEditRow] = useState(null)
  const [form, setForm]     = useState({ name: '', code: '', maxMark: 100, passMark: 50 })
  const [filter, setFilter] = useState('all') // all, STEM, Language, Social Science

  const { data: subjects, isLoading } = useQuery({
    queryKey: ['subjects'],
    queryFn: () => api.get('/subjects').then(r => r.data.data),
  })

  // Filter subjects by category
  const filteredSubjects = subjects?.filter(s => {
    if (filter === 'all') return true
    return SUBJECT_CATEGORIES[s.name] === filter
  }) || []

  // Group subjects by category
  const subjectsByCategory = subjects?.reduce((acc, s) => {
    const category = SUBJECT_CATEGORIES[s.name] || 'Other'
    if (!acc[category]) acc[category] = []
    acc[category].push(s)
    return acc
  }, {}) || {}

  const saveMutation = useMutation({
    mutationFn: (payload) => editRow
      ? api.put(`/subjects/${editRow.id}`, payload)
      : api.post('/subjects', payload),
    onSuccess: () => {
      toast.success(editRow ? 'Subject updated!' : 'Subject created!')
      qc.invalidateQueries(['subjects'])
      setModal(false)
      setEditRow(null)
      setForm({ name: '', code: '', maxMark: 100, passMark: 50 })
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/subjects/${id}`),
    onSuccess: () => { toast.success('Subject deleted'); qc.invalidateQueries(['subjects']) },
    onError: (err) => toast.error(err.response?.data?.message || 'Cannot delete — marks exist for this subject'),
  })

  const openEdit = (s) => {
    setEditRow(s)
    setForm({ name: s.name, code: s.code, maxMark: s.max_mark, passMark: s.pass_mark })
    setModal(true)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Subjects</h1>
          <p className="text-slate-500 text-sm">High school curriculum — {subjects?.length ?? 0} subjects</p>
        </div>
        <Button onClick={() => { setEditRow(null); setForm({ name: '', code: '', maxMark: 100, passMark: 50 }); setModal(true) }}>
          <Plus size={16} /> Add Subject
        </Button>
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'STEM', 'Language', 'Social Science'].map(cat => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              filter === cat
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:border-indigo-300'
            }`}
          >
            {cat === 'all' ? 'All Subjects' : cat}
            {cat !== 'all' && (
              <span className="ml-1.5 text-xs opacity-75">
                ({subjects?.filter(s => SUBJECT_CATEGORIES[s.name] === cat).length ?? 0})
              </span>
            )}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-slate-400">Loading…</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredSubjects.map((s, i) => {
            const category = SUBJECT_CATEGORIES[s.name] || 'Other'
            const colorIndex = subjects.findIndex(sub => sub.id === s.id) % SUBJECT_COLORS.length
            
            return (
              <div key={s.id} className={`bg-white rounded-2xl p-5 shadow-sm border hover:shadow-md transition-shadow ${SUBJECT_COLORS[colorIndex].split(' ')[2]}`}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${SUBJECT_COLORS[colorIndex]}`}>
                      <BookOpen size={18} />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">{s.name}</p>
                      <p className="text-xs text-slate-400 font-mono">{s.code}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors"><Pencil size={14} /></button>
                    <button onClick={() => { if (confirm(`Delete ${s.name}?`)) deleteMutation.mutate(s.id) }}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-red-400 transition-colors"><Trash2 size={14} /></button>
                  </div>
                </div>
                
                {/* Category Badge */}
                <div className="mb-3">
                  <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-semibold ${
                    category === 'STEM' ? 'bg-blue-100 text-blue-700' :
                    category === 'Language' ? 'bg-green-100 text-green-700' :
                    category === 'Social Science' ? 'bg-purple-100 text-purple-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {category}
                  </span>
                </div>

                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Max Mark</span>
                    <span className="font-medium text-slate-700">{s.max_mark}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Pass Mark</span>
                    <span className="font-medium text-green-600">{s.pass_mark}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {filteredSubjects.length === 0 && !isLoading && (
        <div className="py-16 text-center text-slate-400">
          No subjects found in this category
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editRow ? 'Edit Subject' : 'Add Subject'}>
        <form onSubmit={e => { e.preventDefault(); saveMutation.mutate(form) }} className="space-y-4">
          <Input label="Subject Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. Mathematics" />
          <Input label="Code"         value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} required placeholder="e.g. MATH" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Max Mark"  type="number" value={form.maxMark}  onChange={e => setForm(f => ({ ...f, maxMark: e.target.value }))}  required />
            <Input label="Pass Mark" type="number" value={form.passMark} onChange={e => setForm(f => ({ ...f, passMark: e.target.value }))} required />
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1 justify-center" onClick={() => setModal(false)}>Cancel</Button>
            <Button type="submit" className="flex-1 justify-center" loading={saveMutation.isPending}>
              {editRow ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
