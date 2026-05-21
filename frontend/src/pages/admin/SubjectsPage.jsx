import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Plus, Pencil, Trash2, FlaskConical, Globe } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/axios'
import Button from '../../components/ui/Button'
import Modal  from '../../components/ui/Modal'
import Input  from '../../components/ui/Input'

// ── Two categories only ────────────────────────────────────────────────────
const CATEGORIES = ['Natural Science', 'Social Science']

// Natural Science → green/teal palette
// Social Science  → purple/violet palette
const CAT_STYLE = {
  'Natural Science': {
    filter:  'bg-teal-600 text-white',
    badge:   'bg-teal-100 text-teal-700',
    card:    'border-teal-200 bg-teal-50',
    icon:    'bg-teal-100 text-teal-600',
    Icon:    FlaskConical,
  },
  'Social Science': {
    filter:  'bg-purple-600 text-white',
    badge:   'bg-purple-100 text-purple-700',
    card:    'border-purple-200 bg-purple-50',
    icon:    'bg-purple-100 text-purple-600',
    Icon:    Globe,
  },
}

const DEFAULT_STYLE = {
  filter: 'bg-slate-600 text-white',
  badge:  'bg-slate-100 text-slate-700',
  card:   'border-slate-200 bg-slate-50',
  icon:   'bg-slate-100 text-slate-600',
  Icon:   BookOpen,
}

const getStyle = (cat) => CAT_STYLE[cat] ?? DEFAULT_STYLE

const EMPTY_FORM = { name: '', code: '', maxMark: 100, passMark: 50, category: 'Natural Science' }

export default function SubjectsPage() {
  const qc = useQueryClient()
  const [modal, setModal]     = useState(false)
  const [editRow, setEditRow] = useState(null)
  const [form, setForm]       = useState(EMPTY_FORM)
  const [filter, setFilter]   = useState('all')

  // ── Data ──────────────────────────────────────────────────────────────────
  const { data: subjects = [], isLoading } = useQuery({
    queryKey: ['subjects'],
    queryFn: () => api.get('/subjects').then(r => r.data.data),
  })

  // Filter by selected category
  const filtered = filter === 'all'
    ? subjects
    : subjects.filter(s => s.category === filter)

  // Count per category
  const countOf = (cat) => subjects.filter(s => s.category === cat).length

  // ── Mutations ─────────────────────────────────────────────────────────────
  const saveMutation = useMutation({
    mutationFn: (payload) => editRow
      ? api.put(`/subjects/${editRow.id}`, payload)
      : api.post('/subjects', payload),
    onSuccess: () => {
      toast.success(editRow ? 'Subject updated!' : 'Subject created!')
      qc.invalidateQueries(['subjects'])
      setModal(false)
      setEditRow(null)
      setForm(EMPTY_FORM)
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/subjects/${id}`),
    onSuccess: () => {
      toast.success('Subject deleted')
      qc.invalidateQueries(['subjects'])
    },
    onError: () => toast.error('Cannot delete — marks already exist for this subject'),
  })

  const openEdit = (s) => {
    setEditRow(s)
    setForm({
      name:     s.name,
      code:     s.code,
      maxMark:  s.max_mark,
      passMark: s.pass_mark,
      category: s.category ?? 'Natural Science',
    })
    setModal(true)
  }

  const openCreate = () => {
    setEditRow(null)
    setForm(EMPTY_FORM)
    setModal(true)
  }

  const f = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }))

  return (
    <div className="space-y-5">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Subjects</h1>
          <p className="text-slate-500 text-sm">
            {subjects.length} subjects total ·{' '}
            {countOf('Natural Science')} Natural Science ·{' '}
            {countOf('Social Science')} Social Science
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={16} /> Add Subject
        </Button>
      </div>

      {/* ── Filter tabs — only 3 options ── */}
      <div className="flex gap-2 flex-wrap">
        {/* All */}
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all border ${
            filter === 'all'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
              : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
          }`}
        >
          All Subjects
          <span className="ml-1.5 text-xs opacity-75">({subjects.length})</span>
        </button>

        {/* Natural Science */}
        <button
          onClick={() => setFilter('Natural Science')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all border flex items-center gap-1.5 ${
            filter === 'Natural Science'
              ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
              : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
          }`}
        >
          <FlaskConical size={14} />
          Natural Science
          <span className="text-xs opacity-75">({countOf('Natural Science')})</span>
        </button>

        {/* Social Science */}
        <button
          onClick={() => setFilter('Social Science')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all border flex items-center gap-1.5 ${
            filter === 'Social Science'
              ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
              : 'bg-white text-slate-600 border-slate-200 hover:border-purple-300'
          }`}
        >
          <Globe size={14} />
          Social Science
          <span className="text-xs opacity-75">({countOf('Social Science')})</span>
        </button>
      </div>

      {/* ── Subject cards ── */}
      {isLoading ? (
        <div className="py-16 text-center text-slate-400">Loading subjects…</div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center text-slate-400">
          No subjects in this category yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((s) => {
            const style = getStyle(s.category)
            const Icon  = style.Icon
            return (
              <div
                key={s.id}
                className={`rounded-2xl p-5 shadow-sm border-2 hover:shadow-md transition-all ${style.card}`}
              >
                {/* Card header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${style.icon}`}>
                      <Icon size={18} />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">{s.name}</p>
                      <p className="text-xs text-slate-400 font-mono">{s.code}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEdit(s)}
                      className="p-1.5 rounded-lg hover:bg-white/70 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => { if (confirm(`Delete ${s.name}?`)) deleteMutation.mutate(s.id) }}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-red-400 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Category badge */}
                <div className="mb-3">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold ${style.badge}`}>
                    <Icon size={11} />
                    {s.category}
                  </span>
                </div>

                {/* Marks info */}
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Max Mark</span>
                    <span className="font-medium text-slate-700">{s.max_mark}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Pass Mark</span>
                    <span className="font-semibold text-green-600">{s.pass_mark}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Add / Edit Modal ── */}
      <Modal
        open={modal}
        onClose={() => { setModal(false); setEditRow(null) }}
        title={editRow ? `Edit — ${editRow.name}` : 'Add New Subject'}
      >
        <form
          onSubmit={e => {
            e.preventDefault()
            saveMutation.mutate({
              name:         form.name,
              code:         form.code.toUpperCase(),
              maxMark:      parseInt(form.maxMark),
              passMark:     parseInt(form.passMark),
              category:     form.category,
            })
          }}
          className="space-y-4"
        >
          <Input
            label="Subject Name"
            value={form.name}
            onChange={f('name')}
            required
            placeholder="e.g. Biology"
          />

          <Input
            label="Subject Code"
            value={form.code}
            onChange={f('code')}
            required
            placeholder="e.g. BIO"
          />

          {/* Category — the two options only */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Category *</label>
            <div className="grid grid-cols-2 gap-3">
              {CATEGORIES.map(cat => {
                const style    = getStyle(cat)
                const Icon     = style.Icon
                const selected = form.category === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, category: cat }))}
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all ${
                      selected
                        ? `${style.card} border-current`
                        : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                    }`}
                  >
                    <Icon size={16} className={selected ? '' : 'text-slate-400'} />
                    <span className={selected ? 'text-slate-800' : ''}>{cat}</span>
                    {selected && (
                      <span className="ml-auto text-xs font-bold text-indigo-600">✓</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Max Mark"
              type="number"
              value={form.maxMark}
              onChange={f('maxMark')}
              required
              min="1"
              max="100"
            />
            <Input
              label="Pass Mark"
              type="number"
              value={form.passMark}
              onChange={f('passMark')}
              required
              min="1"
              max="100"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              className="flex-1 justify-center"
              onClick={() => { setModal(false); setEditRow(null) }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 justify-center"
              loading={saveMutation.isPending}
            >
              {editRow ? 'Update Subject' : 'Add Subject'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
