import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Trash2, BookOpen, Users, Edit } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/axios'
import Table  from '../../components/ui/Table'
import Button from '../../components/ui/Button'
import Modal  from '../../components/ui/Modal'
import Input  from '../../components/ui/Input'
import Badge  from '../../components/ui/Badge'

const EMPTY_FORM = {
  fullName: '', email: '', password: '',
  employeeCode: '', roleId: 2,
  // Required subject assignment
  subjectId: '', classId: '', semesterId: '',
  // Optional homeroom assignment (only if roleId = 3)
  homeroomClassId: '',
}

export default function TeachersPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage]     = useState(1)
  const [modal, setModal]   = useState(false)
  const [form, setForm]     = useState(EMPTY_FORM)
  const [viewTeacher, setViewTeacher] = useState(null)
  const [assignModal, setAssignModal] = useState(false)
  const [assignForm, setAssignForm] = useState({ teacherId: '', subjectId: '', classId: '', semesterId: '' })

  // ── Data fetches ──────────────────────────────────────────
  const { data, isLoading } = useQuery({
    queryKey: ['teachers', page, search],
    queryFn: () =>
      api.get(`/teachers?page=${page}&limit=15&search=${search}`)
         .then(r => r.data.data),
    keepPreviousData: true,
  })

  const { data: subjects } = useQuery({
    queryKey: ['subjects'],
    queryFn: () => api.get('/subjects').then(r => r.data.data),
  })

  const { data: classes } = useQuery({
    queryKey: ['classes'],
    queryFn: () => api.get('/classes').then(r => r.data.data),
  })

  const { data: semesters } = useQuery({
    queryKey: ['semesters'],
    queryFn: () => api.get('/semesters').then(r => r.data.data),
  })

  // Fetch teacher subjects when viewing details
  const { data: teacherSubjects } = useQuery({
    queryKey: ['teacher-subjects', viewTeacher?.id],
    queryFn: () => api.get(`/teacher-subjects?teacherId=${viewTeacher.id}`).then(r => r.data.data),
    enabled: !!viewTeacher,
  })

  // ── Register mutation — 4 steps ───────────────────────────
  const createMutation = useMutation({
    mutationFn: async (payload) => {
      // Validation: Must have at least one subject assignment
      if (!payload.subjectId || !payload.classId || !payload.semesterId) {
        throw new Error('Subject assignment is required for all teachers')
      }

      // Step 1 — create login account
      const { data: userData } = await api.post('/auth/register', {
        fullName: payload.fullName,
        email:    payload.email,
        password: payload.password,
        roleId:   parseInt(payload.roleId),
      })
      const userId = userData.data.id

      // Step 2 — create teacher profile
      const { data: teacherData } = await api.post('/teachers', {
        userId,
        employeeCode: payload.employeeCode,
        departmentId: null, // Not used in high school
      })
      const teacherId = teacherData.data.id

      // Step 3 — assign subject to class/semester (REQUIRED)
      await api.post('/teacher-subjects', {
        teacherId,
        subjectId:  parseInt(payload.subjectId),
        classId:    parseInt(payload.classId),
        semesterId: parseInt(payload.semesterId),
      })

      // Step 4 — assign as homeroom teacher if role is homeroom_teacher
      if (parseInt(payload.roleId) === 3 && payload.homeroomClassId) {
        await api.put(`/classes/${payload.homeroomClassId}`, {
          homeroomTeacherId: teacherId,
        })
      }
    },
    onSuccess: () => {
      toast.success('Teacher registered and assigned successfully!')
      qc.invalidateQueries(['teachers'])
      qc.invalidateQueries(['classes'])
      setModal(false)
      setForm(EMPTY_FORM)
    },
    onError: (err) => {
      const errors = err.response?.data?.errors
      toast.error(errors?.[0]?.msg || err.response?.data?.message || err.message || 'Registration failed')
    },
  })

  // Assign additional subject mutation
  const assignSubjectMutation = useMutation({
    mutationFn: (payload) => api.post('/teacher-subjects', payload),
    onSuccess: () => {
      toast.success('Subject assigned successfully!')
      qc.invalidateQueries(['teachers'])
      qc.invalidateQueries(['teacher-subjects'])
      setAssignModal(false)
      setAssignForm({ teacherId: '', subjectId: '', classId: '', semesterId: '' })
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to assign subject'),
  })

  // Remove subject assignment mutation
  const removeSubjectMutation = useMutation({
    mutationFn: (id) => api.delete(`/teacher-subjects/${id}`),
    onSuccess: () => {
      toast.success('Subject assignment removed')
      qc.invalidateQueries(['teachers'])
      qc.invalidateQueries(['teacher-subjects'])
    },
    onError: () => toast.error('Failed to remove assignment'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/teachers/${id}`),
    onSuccess: () => { toast.success('Teacher deactivated'); qc.invalidateQueries(['teachers']) },
    onError: () => toast.error('Failed to deactivate'),
  })

  const f = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }))
  const af = (field) => (e) => setAssignForm(prev => ({ ...prev, [field]: e.target.value }))

  const openAssignModal = (teacher) => {
    setAssignForm({ 
      teacherId: teacher.id, 
      subjectId: '', 
      classId: '', 
      semesterId: semesters?.find(s => s.is_current)?.id || '' 
    })
    setAssignModal(true)
  }

  // ── Table columns ─────────────────────────────────────────
  const columns = [
    { key: 'employee_code', label: 'Code' },
    { key: 'full_name',     label: 'Name' },
    { key: 'email',         label: 'Email' },
    {
      key: 'role', label: 'Role',
      render: r => <Badge label={r.role?.replace(/_/g, ' ')} variant="teacher" />,
    },
    {
      key: 'subjects_count', label: 'Teaching',
      render: r => (
        <div className="flex items-center gap-2">
          {r.subjects_count > 0 ? (
            <>
              <BookOpen size={14} className="text-indigo-500" />
              <span className="font-semibold text-indigo-600">
                {r.subjects_count} {r.subjects_count === 1 ? 'subject' : 'subjects'}
              </span>
            </>
          ) : (
            <span className="text-amber-500 text-xs font-medium">No subjects</span>
          )}
        </div>
      ),
    },
    {
      key: 'classes_count', label: 'Classes',
      render: r => (
        <span className={`font-semibold ${r.classes_count > 0 ? 'text-blue-600' : 'text-slate-400'}`}>
          {r.classes_count ?? 0}
        </span>
      ),
    },
    {
      key: 'is_active', label: 'Status',
      render: r => <Badge label={r.is_active ? 'Active' : 'Inactive'} variant={r.is_active ? 'active' : 'inactive'} />,
    },
    {
      key: 'actions', label: 'Actions',
      render: (r) => (
        <div className="flex gap-1">
          <button
            onClick={() => setViewTeacher(r)}
            className="p-1.5 rounded-lg hover:bg-indigo-50 text-indigo-500 transition-colors"
            title="View Details"
          >
            <Users size={15} />
          </button>
          <button
            onClick={() => openAssignModal(r)}
            className="p-1.5 rounded-lg hover:bg-green-50 text-green-500 transition-colors"
            title="Assign Subject"
          >
            <Plus size={15} />
          </button>
          <button
            onClick={() => { if (confirm(`Deactivate ${r.full_name}?`)) deleteMutation.mutate(r.id) }}
            className="p-1.5 rounded-lg hover:bg-red-50 text-red-400 transition-colors"
            title="Deactivate"
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Teachers</h1>
          <p className="text-slate-500 text-sm">{data?.total ?? 0} teaching staff</p>
        </div>
        <Button onClick={() => { setForm(EMPTY_FORM); setModal(true) }}>
          <Plus size={16} /> Add Teacher
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
          placeholder="Search teachers…"
          className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      <Table columns={columns} data={data?.teachers} loading={isLoading} />

      {/* Pagination */}
      {data?.pages > 1 && (
        <div className="flex items-center gap-2 justify-end">
          <Button variant="secondary" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</Button>
          <span className="text-sm text-slate-500">Page {page} of {data.pages}</span>
          <Button variant="secondary" size="sm" disabled={page === data.pages} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}

      {/* Register Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title="Register Teacher" size="md">
        <form onSubmit={e => { e.preventDefault(); createMutation.mutate(form) }} className="space-y-4">

          {/* ── Personal info ── */}
          <div className="bg-slate-50 rounded-lg p-4 space-y-3">
            <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Personal Information</p>
            <Input label="Full Name"     value={form.fullName}     onChange={f('fullName')}     required placeholder="e.g. Kebede Alemu" />
            <Input label="Email"         type="email" value={form.email} onChange={f('email')} required placeholder="teacher@school.edu" />
            <Input label="Password"      type="password" value={form.password} onChange={f('password')} required placeholder="Min. 6 characters" />
            <Input label="Employee Code" value={form.employeeCode} onChange={f('employeeCode')} required placeholder="e.g. TCH-005" />
          </div>

          {/* Role */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Role *</label>
            <select value={form.roleId} onChange={f('roleId')}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100">
              <option value={2}>Subject Teacher</option>
              <option value={3}>Homeroom Teacher</option>
            </select>
            <p className="text-xs text-slate-500 mt-1">
              {parseInt(form.roleId) === 3 ? 'Homeroom teachers must also teach at least one subject' : 'Subject teachers focus on teaching specific subjects'}
            </p>
          </div>

          {/* ── Subject Assignment (REQUIRED) ── */}
          <div className="pt-2 border-t border-slate-200">
            <div className="bg-indigo-50 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2">
                <BookOpen size={16} className="text-indigo-600" />
                <p className="text-xs font-semibold text-indigo-900 uppercase tracking-wide">
                  Subject Assignment (Required)
                </p>
              </div>

              {/* Subject */}
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-slate-700">Subject *</label>
                <select value={form.subjectId} onChange={f('subjectId')} required
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100">
                  <option value="">— Select subject —</option>
                  {(subjects ?? []).map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Class */}
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-slate-700">Class *</label>
                  <select value={form.classId} onChange={f('classId')} required
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100">
                    <option value="">— Select class —</option>
                    {(classes ?? []).map(c => (
                      <option key={c.id} value={c.id}>Grade {c.grade}{c.section}</option>
                    ))}
                  </select>
                </div>

                {/* Semester */}
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-slate-700">Semester *</label>
                  <select value={form.semesterId} onChange={f('semesterId')} required
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100">
                    <option value="">— Select semester —</option>
                    {(semesters ?? []).map(s => (
                      <option key={s.id} value={s.id}>{s.year_label} — Sem {s.semester_number}</option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="text-xs text-indigo-700 bg-indigo-100 rounded p-2">
                Every teacher must be assigned to at least one subject. Additional subjects can be added later.
              </p>
            </div>
          </div>

          {/* ── Homeroom Assignment (Optional for Homeroom Teachers) ── */}
          {parseInt(form.roleId) === 3 && (
            <div className="pt-2 border-t border-slate-200">
              <div className="bg-blue-50 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Users size={16} className="text-blue-600" />
                  <p className="text-xs font-semibold text-blue-900 uppercase tracking-wide">
                    Homeroom Class Assignment (Optional)
                  </p>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-slate-700">Homeroom Class</label>
                  <select value={form.homeroomClassId} onChange={f('homeroomClassId')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100">
                    <option value="">— Select class to manage —</option>
                    {(classes ?? []).map(c => (
                      <option key={c.id} value={c.id}>
                        Grade {c.grade}{c.section} {c.homeroom_teacher ? `(Currently: ${c.homeroom_teacher})` : '(No homeroom teacher)'}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-blue-700">
                    Assign this teacher as the homeroom teacher for a specific class. Can be set later if needed.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1 justify-center" onClick={() => setModal(false)}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1 justify-center" loading={createMutation.isPending}>
              Register Teacher
            </Button>
          </div>
        </form>
      </Modal>

      {/* Assign Additional Subject Modal */}
      <Modal open={assignModal} onClose={() => setAssignModal(false)} title="Assign Additional Subject" size="sm">
        <form onSubmit={e => { e.preventDefault(); assignSubjectMutation.mutate(assignForm) }} className="space-y-4">
          <div className="bg-indigo-50 rounded-lg p-3 mb-4">
            <p className="text-sm text-indigo-900 font-medium">
              Assign another subject to this teacher
            </p>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Subject *</label>
            <select value={assignForm.subjectId} onChange={af('subjectId')} required
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100">
              <option value="">— Select subject —</option>
              {(subjects ?? []).map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Class *</label>
            <select value={assignForm.classId} onChange={af('classId')} required
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100">
              <option value="">— Select class —</option>
              {(classes ?? []).map(c => (
                <option key={c.id} value={c.id}>Grade {c.grade}{c.section}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Semester *</label>
            <select value={assignForm.semesterId} onChange={af('semesterId')} required
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100">
              <option value="">— Select semester —</option>
              {(semesters ?? []).map(s => (
                <option key={s.id} value={s.id}>{s.year_label} — Sem {s.semester_number}</option>
              ))}
            </select>
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1 justify-center" onClick={() => setAssignModal(false)}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1 justify-center" loading={assignSubjectMutation.isPending}>
              Assign Subject
            </Button>
          </div>
        </form>
      </Modal>

      {/* Teacher Details Modal */}
      <Modal open={!!viewTeacher} onClose={() => setViewTeacher(null)} title={`${viewTeacher?.full_name} - Teaching Assignments`} size="lg">
        <div className="space-y-4">
          {/* Teacher Info */}
          <div className="bg-slate-50 rounded-lg p-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-slate-500">Employee Code:</span>
                <span className="ml-2 font-semibold text-slate-800">{viewTeacher?.employee_code}</span>
              </div>
              <div>
                <span className="text-slate-500">Email:</span>
                <span className="ml-2 font-medium text-slate-700">{viewTeacher?.email}</span>
              </div>
              <div>
                <span className="text-slate-500">Role:</span>
                <span className="ml-2">
                  <Badge label={viewTeacher?.role?.replace(/_/g, ' ')} variant="teacher" />
                </span>
              </div>
              <div>
                <span className="text-slate-500">Status:</span>
                <span className="ml-2">
                  <Badge label={viewTeacher?.is_active ? 'Active' : 'Inactive'} variant={viewTeacher?.is_active ? 'active' : 'inactive'} />
                </span>
              </div>
            </div>
          </div>

          {/* Subject Assignments */}
          <div>
            <h4 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
              <BookOpen size={16} className="text-indigo-500" />
              Subject Assignments
            </h4>
            {teacherSubjects && teacherSubjects.length > 0 ? (
              <div className="space-y-2">
                {teacherSubjects.map((ts) => (
                  <div key={ts.id} className="flex items-center justify-between bg-white border border-slate-200 rounded-lg p-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center">
                        <BookOpen size={18} className="text-indigo-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800">{ts.subject} ({ts.code})</p>
                        <p className="text-xs text-slate-500">
                          Grade {ts.grade}{ts.section} • {ts.year_label} Sem {ts.semester_number}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => { if (confirm(`Remove ${ts.subject} assignment?`)) removeSubjectMutation.mutate(ts.id) }}
                      className="p-2 rounded-lg hover:bg-red-50 text-red-400 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-400 bg-slate-50 rounded-lg">
                No subject assignments yet
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <Button onClick={() => setViewTeacher(null)}>Close</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
