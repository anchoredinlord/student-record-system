import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Plus, Pencil, Trash2, FlaskConical, Globe, Calculator, BookMarked } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/axios'
import Button from '../../components/ui/Button'
import Modal  from '../../components/ui/Modal'
import Input  from '../../components/ui/Input'

// Color + icon per subject category
const SUBJECT_STYLE = {
  MATH: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-100', icon: Calculator },
  ENG:  { bg: 'bg-blue-50',   text: 'text-blue-700',   border: 'border-blue-100',   icon: BookOpen },
  BIO:  { bg: 'bg-green-50',  text: 'text-green-700',  border: 'border-green-100',  icon: FlaskConical },
  CHEM: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-100', icon: FlaskConical },
  PHY:  { bg: 'bg-amber-50',  text: 'text-amber-700',  border: 'border-amber-100',  icon: FlaskConical },
  HIST: { bg: 'bg-rose-50',   text: 'text-rose-700',   border: 'border-rose-100',   icon: BookMarked },
  GEO:  { bg: 'bg-teal-50',   text: 'text-teal-700',   border: 'border-teal-100',   icon: Globe },
  CIV:  { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-100', icon: BookMarked },
  ECON: { bg: 'bg-cyan-50',   text: 'text-cyan-700',   border: 'border-cyan-100',   icon: BookMarked },
  SOC:  { bg: 'bg-pink-50',   text: 'text-pink-700',   border: 'border-pink-100',   icon: Globe },
}

const DEFAULT_STYLE = { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-100', icon: BookOpen }

// Group subjects by category for display
const CATEGORIES = [
  {
    label: 'Natural Science',
    description: 'Mathematics, English, Biology, Chemistry, Physics',
    codes: ['MATH', 'ENG', 'BIO', 'CHEM', 'PHY'],
    color: 'text-green-700 bg-green-50 border-green-200',
  },
  {
    label: 'Social Science',
    description: 'Mathematics, English, History, Geography, Civics, Economics',
    codes: ['MATH', 'ENG', 'HIST', 'GEO', 'CIV', 'ECON'],
    color: 'text-rose-700 bg-rose-50 border-rose-200',
  },
]

const EMPTY_FORM = { name: '', code: '', maxMark: 100, passMark: 50 }

export default function SubjectsPage() {
  const qc = useQueryClient()
  const [modal, setModal]     = useState(false)
  const [editRow, setEditRow] = useState(null)
  const [form, setForm]       = useState(EMPTY_FORM)

  const { data: subjects, isLoading } = useQuery({
    queryKey: ['subjects'],
    queryFn: () => api.get('/subjects').then(r => r.data.data),
  })

  const saveMutation = useMutation({
    mutationFn: (payload) => editRow
      ? api.put(`/subjects/${editRow.id}`, payload)
      : api.post('/subjects', payload),
    onSuccess: () => {
      toast.success(editRow ? 'Subject updated!' : 'Subject added!')
      qc.invalidateQueries(['subjects'])
      setModal(false)
      setEditRow(null)
      setForm(EMPTY_FORM)
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/subjects/${id}`),
    onSuccess: () => { toast.success('Subject removed'); qc.invalidateQueries(['subjects']) },
    onError: () => toast.error('Cannot delete — marks exist for this subject'),
  })

  const openEdit = (s) => {
    setEditRow(s)
    setForm({ name: s.name, code: s.code, maxMark: s.max_mark, passMark: s.pass_mark })
    setModal(true)
  }

  const openAdd = () => {
    setEditRow(null)
    setForm(EMPTY_FORM)
    setModal(true)
  }

  const f = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }))

  // Build a map for quick lookup
  const subjectMap = {}
  ;(subjects ?? []).forEach(s => { subjectMap[s.code] = s })

  const renderSubjectCard = (s) => {
    if (!s) return null
    const style = SUBJECT_STYLE[s.code] ?? DEFAULT_STYLE
    const Icon  = style.icon
    return (
      <div key={s.id}
        className={`relative bg-white rounded-2xl p-4 shadow-sm border ${style.border} hover:shadow-md transition-all group`}>
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${style.bg} ${style.text}`}>
              <Icon size={18} />
            </div>
            <div>
              <p className="font-semibold text-slate-800 text-sm">{s.name}</p>
              <span className={`text-xs font-mono font-bold px-1.5 py-0.5 rounded ${style.bg} ${style.text}`}>
                {s.code}
              </span>
            </div>
          </div>
          {/* Action buttons — show on hover */}
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={() => openEdit(s)}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
              <Pencil size={13} />
            </button>
            <button onClick={() => { if (confirm(`Remove ${s.name}?`)) deleteMutation.mutate(s.id) }}
              className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors">
              <Trash2 size={13} />
            </button>
          </div>
        </div>
        <div className="flex justify-between text-xs text-slate-500 pt-2 border-t border-slate-50">
          <span>Max: <strong className="text-slate-700">{s.max_mark}</strong></span>
          <span>Pass: <strong className="text-green-600">{s.pass_mark}</strong></span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Subjects</h1>
          <p className="text-slate-500 text-sm">
            {subjects?.length ?? 0} subjects — Natural Science · Social Science
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus size={16} /> Add Subject
        </Button>
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-slate-400">Loading subjects…</div>
      ) : (
        <div className="space-y-6">
          {/* Render each category */}
          {CATEGORIES.map(cat => {
            const catSubjects = cat.codes
              .map(code => subjectMap[code])
              .filter(Boolean)
            if (!catSubjects.length) return null
            return (
              <div key={cat.label}>
                {/* Category header */}
                <div className="flex items-center gap-3 mb-4">
                  <div className={`px-3 py-1 rounded-full text-xs font-bold border ${cat.color}`}>
                    {cat.label}
                  </div>
                  <p className="text-xs text-slate-400">{cat.description}</p>
                  <div className="flex-1 h-px bg-slate-100" />
                  <span className="text-xs text-slate-400 font-medium">
                    {catSubjects.length} {catSubjects.length === 1 ? 'subject' : 'subjects'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {catSubjects.map(renderSubjectCard)}
                </div>
              </div>
            )
          })}

        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modal}
        onClose={() => { setModal(false); setEditRow(null) }}
        title={editRow ? `Edit — ${editRow.name}` : 'Add New Subject'}
        size="sm"
      >
        <form onSubmit={e => { e.preventDefault(); saveMutation.mutate(form) }} className="space-y-4">
          <Input
            label="Subject Name"
            value={form.name}
            onChange={f('name')}
            required
            placeholder="e.g. History"
          />
          <Input
            label="Subject Code"
            value={form.code}
            onChange={f('code')}
            required
            placeholder="e.g. HIST"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Max Mark"  type="number" value={form.maxMark}  onChange={f('maxMark')}  required />
            <Input label="Pass Mark" type="number" value={form.passMark} onChange={f('passMark')} required />
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1 justify-center"
              onClick={() => { setModal(false); setEditRow(null) }}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1 justify-center" loading={saveMutation.isPending}>
              {editRow ? 'Update' : 'Add Subject'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
