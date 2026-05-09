import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Pencil, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/axios'
import Table  from '../../components/ui/Table'
import Button from '../../components/ui/Button'
import Modal  from '../../components/ui/Modal'
import Input  from '../../components/ui/Input'
import Badge  from '../../components/ui/Badge'

const EMPTY_FORM = {
  fullName: '', email: '', password: '',
  studentId: '', gender: 'M',
  classId: '', semesterId: '',
}

export default function StudentsPage() {
  const qc = useQueryClient()
  const [search, setSearch]   = useState('')
  const [page, setPage]       = useState(1)
  const [modal, setModal]     = useState(false)
  const [editRow, setEditRow] = useState(null)
  const [form, setForm]       = useState(EMPTY_FORM)

  // ── Data fetches ──────────────────────────────────────────
  const { data, isLoading } = useQuery({
    queryKey: ['students', page, search],
    queryFn: () =>
      api.get(`/students?page=${page}&limit=15&search=${search}`)
         .then(r => r.data.data),
    keepPreviousData: true,
  })

  // Fetch classes for the enrollment dropdown
  const { data: classes } = useQuery({
    queryKey: ['classes'],
    queryFn: () => api.get('/classes').then(r => r.data.data),
  })

  // Fetch semesters for the enrollment dropdown
  const { data: semesters } = useQuery({
    queryKey: ['semesters'],
    queryFn: () => api.get('/semesters').then(r => r.data.data),
  })

  // ── Create mutation — 3 steps in one ─────────────────────
  const createMutation = useMutation({
    mutationFn: async (payload) => {
      // Step 1 — create login account
      const { data: authData } = await api.post('/auth/register', {
        fullName:  payload.fullName,
        email:     payload.email,
        password:  payload.password,
        roleId:    4,
      })
      const userId = authData.data.id

      // Step 2 — create student profile
      const { data: studentData } = await api.post('/students', {
        userId,
        studentId: payload.studentId,
        gender:    payload.gender,
      })
      const studentId = studentData.data.id

      // Step 3 — enroll in class (only if class + semester selected)
      if (payload.classId && payload.semesterId) {
        await api.post('/enrollments', {
          studentId,
          classId:    parseInt(payload.classId),
          semesterId: parseInt(payload.semesterId),
        })
      }
    },
    onSuccess: () => {
      toast.success('Student registered and enrolled!')
      qc.invalidateQueries(['students'])
      setModal(false)
      setForm(EMPTY_FORM)
    },
    onError: (err) => {
      const errors = err.response?.data?.errors
      toast.error(errors?.[0]?.msg || err.response?.data?.message || 'Registration failed')
    },
  })

  // ── Update mutation ───────────────────────────────────────
  const updateMutation = useMutation({
    mutationFn: (payload) =>
      api.put(`/students/${editRow.id}`, {
        fullName: payload.fullName,
        gender:   payload.gender,
      }),
    onSuccess: () => {
      toast.success('Student updated!')
      qc.invalidateQueries(['students'])
      setModal(false)
      setEditRow(null)
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Update failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/students/${id}`),
    onSuccess: () => { toast.success('Student deactivated'); qc.invalidateQueries(['students']) },
    onError: () => toast.error('Failed to deactivate'),
  })

  const openEdit = (row) => {
    setEditRow(row)
    setForm({ ...EMPTY_FORM, fullName: row.full_name, gender: row.gender })
    setModal(true)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    editRow ? updateMutation.mutate(form) : createMutation.mutate(form)
  }

  // ── Table columns ─────────────────────────────────────────
  const columns = [
    { key: 'student_id', label: 'Student ID' },
    { key: 'full_name',  label: 'Name' },
    { key: 'gender',     label: 'Gender', render: r => r.gender === 'M' ? 'Male' : 'Female' },
    { key: 'email',      label: 'Email' },
    {
      key: 'grade', label: 'Class',
      render: r => r.grade
        ? <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md text-xs font-semibold">Grade {r.grade}{r.section}</span>
        : <span className="text-amber-500 text-xs font-medium">No class</span>,
    },
    {
      key: 'is_active', label: 'Status',
      render: r => <Badge label={r.is_active ? 'Active' : 'Inactive'} variant={r.is_active ? 'active' : 'inactive'} />,
    },
    {
      key: 'actions', label: '',
      render: (r) => (
        <div className="flex gap-2">
          <button onClick={() => openEdit(r)}
            className="p-1.5 rounded-lg hover:bg-indigo-50 text-indigo-500 transition-colors">
            <Pencil size={15} />
          </button>
          <button onClick={() => { if (confirm('Deactivate this student?')) deleteMutation.mutate(r.id) }}
            className="p-1.5 rounded-lg hover:bg-red-50 text-red-400 transition-colors">
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  const f = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }))

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Students</h1>
          <p className="text-slate-500 text-sm">{data?.total ?? 0} registered students</p>
        </div>
        <Button onClick={() => { setEditRow(null); setForm(EMPTY_FORM); setModal(true) }}>
          <Plus size={16} /> Add Student
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
          placeholder="Search by name or ID…"
          className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      <Table columns={columns} data={data?.students} loading={isLoading} />

      {/* Pagination */}
      {data?.pages > 1 && (
        <div className="flex items-center gap-2 justify-end">
          <Button variant="secondary" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</Button>
          <span className="text-sm text-slate-500">Page {page} of {data.pages}</span>
          <Button variant="secondary" size="sm" disabled={page === data.pages} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}

      {/* Register / Edit Modal */}
      <Modal
        open={modal}
        onClose={() => { setModal(false); setEditRow(null) }}
        title={editRow ? 'Edit Student' : 'Register Student'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">

          {/* ── Personal info ── */}
          <Input
            label="Full Name"
            value={form.fullName}
            onChange={f('fullName')}
            required
            placeholder="e.g. Abebe Kebede"
          />

          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={f('email')}
            required
            placeholder="student@school.edu"
          />

          {!editRow && (
            <Input
              label="Password"
              type="password"
              value={form.password}
              onChange={f('password')}
              required
              placeholder="Min. 6 characters"
            />
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Student ID"
              value={form.studentId}
              onChange={f('studentId')}
              required={!editRow}
              placeholder="e.g. ABC005/26"
            />
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">Gender</label>
              <select
                value={form.gender}
                onChange={f('gender')}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="M">Male</option>
                <option value="F">Female</option>
              </select>
            </div>
          </div>

          {/* ── Enrollment (only on create) ── */}
          {!editRow && (
            <div className="pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">
                Class Enrollment
              </p>
              <div className="grid grid-cols-2 gap-3">
                {/* Class dropdown */}
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-slate-700">Class</label>
                  <select
                    value={form.classId}
                    onChange={f('classId')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                  >
                    <option value="">— Select class —</option>
                    {(classes ?? []).map(c => (
                      <option key={c.id} value={c.id}>
                        Grade {c.grade}{c.section} ({c.year_label})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Semester dropdown */}
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-slate-700">Semester</label>
                  <select
                    value={form.semesterId}
                    onChange={f('semesterId')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                  >
                    <option value="">— Select semester —</option>
                    {(semesters ?? []).map(s => (
                      <option key={s.id} value={s.id}>
                        {s.year_label} — Semester {s.semester_number}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Optional — you can enroll the student later from the Classes page.
              </p>
            </div>
          )}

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
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {editRow ? 'Update' : 'Register'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
