import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Users, Pencil } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/axios'
import Button from '../../components/ui/Button'
import Modal  from '../../components/ui/Modal'
import Input  from '../../components/ui/Input'

// ── Color palette — one color per grade number, consistent across all sections ──
// Grade 9 → indigo, Grade 10 → blue, Grade 11 → teal, Grade 12 → purple,
// Grade 7 → amber, Grade 8 → rose, anything else → slate
const GRADE_COLORS = {
  '7':  { card: 'border-amber-200  bg-amber-50',   badge: 'bg-amber-100  text-amber-700',   dot: 'bg-amber-400'   },
  '8':  { card: 'border-rose-200   bg-rose-50',    badge: 'bg-rose-100   text-rose-700',    dot: 'bg-rose-400'    },
  '9':  { card: 'border-indigo-200 bg-indigo-50',  badge: 'bg-indigo-100 text-indigo-700',  dot: 'bg-indigo-500'  },
  '10': { card: 'border-blue-200   bg-blue-50',    badge: 'bg-blue-100   text-blue-700',    dot: 'bg-blue-500'    },
  '11': { card: 'border-teal-200   bg-teal-50',    badge: 'bg-teal-100   text-teal-700',    dot: 'bg-teal-500'    },
  '12': { card: 'border-purple-200 bg-purple-50',  badge: 'bg-purple-100 text-purple-700',  dot: 'bg-purple-500'  },
}

const getGradeColor = (grade) =>
  GRADE_COLORS[String(grade)] ?? { card: 'border-slate-200 bg-slate-50', badge: 'bg-slate-100 text-slate-700', dot: 'bg-slate-400' }

const EMPTY_FORM = { grade: '', section: '', academicYearId: '', homeroomTeacherId: '' }

export default function ClassesPage() {
  const qc = useQueryClient()
  const [modal, setModal]     = useState(false)
  const [editRow, setEditRow] = useState(null)
  const [form, setForm]       = useState(EMPTY_FORM)

  // ── Data ──────────────────────────────────────────────────────────────────
  const { data: classes = [], isLoading } = useQuery({
    queryKey: ['classes'],
    queryFn: () => api.get('/classes').then(r => r.data.data),
  })

  const { data: teachersData } = useQuery({
    queryKey: ['teachersList'],
    queryFn: () => api.get('/teachers').then(r => r.data.data),
  })
  const teachers = teachersData?.teachers ?? []

  const { data: semesters = [] } = useQuery({
    queryKey: ['semesters'],
    queryFn: () => api.get('/semesters').then(r => r.data.data),
  })

  // Extract unique academic years from semesters
  const academicYears = (() => {
    const seen = new Set()
    return semesters
      .filter(s => { if (seen.has(s.academic_year_id)) return false; seen.add(s.academic_year_id); return true })
      .map(s => ({ id: s.academic_year_id, year_label: s.year_label }))
  })()

  // ── Group classes by grade number, sorted numerically ─────────────────────
  const grouped = classes.reduce((acc, c) => {
    const g = String(c.grade)
    if (!acc[g]) acc[g] = []
    acc[g].push(c)
    return acc
  }, {})

  // Sort grade keys numerically: 9, 10, 11, 12...
  const sortedGrades = Object.keys(grouped).sort((a, b) => parseInt(a) - parseInt(b))

  // Within each grade, sort sections alphabetically: A, B, C...
  sortedGrades.forEach(g => {
    grouped[g].sort((a, b) => a.section.localeCompare(b.section))
  })

  // ── Mutations ─────────────────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: (p) => api.post('/classes', p),
    onSuccess: () => {
      toast.success('Class created!')
      qc.invalidateQueries(['classes'])
      setModal(false); setForm(EMPTY_FORM)
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to create class'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => api.put(`/classes/${id}`, payload),
    onSuccess: () => {
      toast.success('Class updated!')
      qc.invalidateQueries(['classes'])
      setModal(false); setEditRow(null); setForm(EMPTY_FORM)
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to update class'),
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    const payload = {
      grade:             form.grade,
      section:           form.section,
      academicYearId:    parseInt(form.academicYearId),
      homeroomTeacherId: form.homeroomTeacherId ? parseInt(form.homeroomTeacherId) : null,
    }
    editRow
      ? updateMutation.mutate({ id: editRow.id, payload })
      : createMutation.mutate(payload)
  }

  const openEdit = (c) => {
    setEditRow(c)
    setForm({
      grade:             c.grade,
      section:           c.section,
      academicYearId:    String(c.academic_year_id),
      homeroomTeacherId: c.homeroom_teacher_id ? String(c.homeroom_teacher_id) : '',
    })
    setModal(true)
  }

  const openCreate = () => {
    setEditRow(null)
    setForm({ ...EMPTY_FORM, academicYearId: academicYears[0] ? String(academicYears[0].id) : '' })
    setModal(true)
  }

  const isPending = createMutation.isPending || updateMutation.isPending

  // ── Summary stats ──────────────────────────────────────────────────────────
  const totalStudents = classes.reduce((s, c) => s + parseInt(c.student_count || 0), 0)

  return (
    <div className="space-y-6">

      {/* ── Page header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Classes</h1>
          <p className="text-slate-500 text-sm">
            {classes.length} classes · {totalStudents} students enrolled
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={16} /> Add Class
        </Button>
      </div>

      {/* ── Grade legend ── */}
      {sortedGrades.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {sortedGrades.map(g => {
            const color = getGradeColor(g)
            return (
              <span
                key={g}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${color.badge} ${color.card}`}
              >
                <span className={`w-2 h-2 rounded-full ${color.dot}`} />
                Grade {g} ({grouped[g].length} {grouped[g].length === 1 ? 'class' : 'classes'})
              </span>
            )
          })}
        </div>
      )}

      {/* ── Loading ── */}
      {isLoading && (
        <div className="py-16 text-center text-slate-400">Loading classes…</div>
      )}

      {/* ── Grouped class cards ── */}
      {!isLoading && sortedGrades.length === 0 && (
        <div className="py-16 text-center text-slate-400">
          No classes yet. Click <strong>Add Class</strong> to create one.
        </div>
      )}

      {!isLoading && sortedGrades.map(grade => {
        const color = getGradeColor(grade)
        const gradeClasses = grouped[grade]
        const gradeStudents = gradeClasses.reduce((s, c) => s + parseInt(c.student_count || 0), 0)

        return (
          <div key={grade}>
            {/* Grade group header */}
            <div className="flex items-center gap-3 mb-3">
              <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full border font-bold text-sm ${color.badge} ${color.card}`}>
                <span className={`w-2.5 h-2.5 rounded-full ${color.dot}`} />
                Grade {grade}
              </div>
              <div className="flex-1 h-px bg-slate-200" />
              <span className="text-xs text-slate-400">
                {gradeClasses.length} {gradeClasses.length === 1 ? 'section' : 'sections'} · {gradeStudents} students
              </span>
            </div>

            {/* Cards for this grade */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {gradeClasses.map(c => (
                <div
                  key={c.id}
                  className={`rounded-2xl p-5 shadow-sm border-2 hover:shadow-md transition-all ${color.card}`}
                >
                  {/* Card header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      {/* Grade badge */}
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg ${color.badge}`}>
                        {c.grade}{c.section}
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">Grade {c.grade}{c.section}</p>
                        <p className="text-xs text-slate-400">{c.year_label}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => openEdit(c)}
                      className="p-2 rounded-lg hover:bg-white/60 text-slate-400 hover:text-slate-600 transition-colors"
                      title="Edit class"
                    >
                      <Pencil size={15} />
                    </button>
                  </div>

                  {/* Card body */}
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Homeroom</span>
                      <span className="font-medium text-slate-700 truncate max-w-[140px] text-right">
                        {c.homeroom_teacher
                          ? c.homeroom_teacher
                          : <span className="text-amber-500 text-xs font-medium italic">Not assigned</span>
                        }
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1">
                        <Users size={13} /> Students
                      </span>
                      <span className={`font-bold text-sm ${parseInt(c.student_count) > 0 ? 'text-slate-800' : 'text-slate-400'}`}>
                        {c.student_count}
                      </span>
                    </div>
                  </div>

                  {/* Section label */}
                  <div className="mt-3 pt-3 border-t border-white/50">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-md ${color.badge}`}>
                      Section {c.section}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      })}

      {/* ── Create / Edit Modal ── */}
      <Modal
        open={modal}
        onClose={() => { setModal(false); setEditRow(null) }}
        title={editRow ? `Edit Grade ${editRow.grade}${editRow.section}` : 'Create New Class'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Grade"
              value={form.grade}
              onChange={e => setForm(f => ({ ...f, grade: e.target.value }))}
              required
              placeholder="e.g. 9"
              disabled={!!editRow}
            />
            <Input
              label="Section"
              value={form.section}
              onChange={e => setForm(f => ({ ...f, section: e.target.value.toUpperCase() }))}
              required
              placeholder="e.g. A"
              disabled={!!editRow}
            />
          </div>

          {/* Preview of the class name */}
          {form.grade && form.section && (
            <div className={`rounded-xl px-4 py-2 text-sm font-semibold text-center border ${getGradeColor(form.grade).badge} ${getGradeColor(form.grade).card}`}>
              Grade {form.grade}{form.section.toUpperCase()}
            </div>
          )}

          {/* Academic Year */}
          {!editRow && (
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">Academic Year *</label>
              <select
                value={form.academicYearId}
                onChange={e => setForm(f => ({ ...f, academicYearId: e.target.value }))}
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">— Select year —</option>
                {academicYears.map(y => (
                  <option key={y.id} value={y.id}>{y.year_label}</option>
                ))}
              </select>
            </div>
          )}

          {/* Homeroom Teacher */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Homeroom Teacher</label>
            <select
              value={form.homeroomTeacherId}
              onChange={e => setForm(f => ({ ...f, homeroomTeacherId: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">— None / Not assigned yet —</option>
              {teachers
                .filter(t => t.role === 'homeroom_teacher')
                .map(t => {
                  const alreadyAssigned = classes.find(
                    c => c.homeroom_teacher_id === t.id && c.id !== editRow?.id
                  )
                  return (
                    <option key={t.id} value={t.id}>
                      {t.full_name} ({t.employee_code})
                      {alreadyAssigned ? ` — assigned to Grade ${alreadyAssigned.grade}${alreadyAssigned.section}` : ''}
                    </option>
                  )
                })
              }
            </select>
            <p className="text-xs text-slate-400 mt-1">
              Only homeroom teachers are listed here.
            </p>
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
              loading={isPending}
            >
              {editRow ? 'Update Class' : 'Create Class'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
