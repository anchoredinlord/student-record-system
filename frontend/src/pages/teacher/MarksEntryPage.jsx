import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Save, Send, BookOpen, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/axios'
import Button from '../../components/ui/Button'

export default function MarksEntryPage() {
  const qc = useQueryClient()

  // ── Selected assignment ────────────────────────────────────────────────────
  // Each assignment = { id, subject_id, subject, code, class_id, grade, section, semester_id, semester_number, year_label }
  const [selectedAssignment, setSelectedAssignment] = useState(null)

  // scores map: { [student_db_id]: scoreString }
  const [scores, setScores] = useState({})

  // ── Step 1: Fetch this teacher's own subject assignments ───────────────────
  const { data: assignments = [], isLoading: loadingAssignments } = useQuery({
    queryKey: ['myAssignments'],
    queryFn: () =>
      api.get('/teacher-subjects').then(r => r.data.data),
  })

  // Auto-select the first assignment when they load
  useEffect(() => {
    if (assignments.length > 0 && !selectedAssignment) {
      setSelectedAssignment(assignments[0])
    }
  }, [assignments])

  // Reset scores when assignment changes
  useEffect(() => {
    setScores({})
  }, [selectedAssignment?.id])

  // ── Step 2: Fetch students enrolled in the selected class/semester ─────────
  const { data: enrolledStudents = [], isLoading: loadingStudents } = useQuery({
    queryKey: ['enrolledStudents', selectedAssignment?.class_id, selectedAssignment?.semester_id],
    queryFn: () =>
      api
        .get(`/classes/${selectedAssignment.class_id}/students?semesterId=${selectedAssignment.semester_id}`)
        .then(r => r.data.data),
    enabled: !!selectedAssignment?.class_id && !!selectedAssignment?.semester_id,
  })

  // ── Step 3: Fetch existing marks for this specific subject+class+semester ──
  // Filter to only this subject so pre-fill and submitted check are accurate
  const { data: existingMarks = [] } = useQuery({
    queryKey: ['existingMarks', selectedAssignment?.subject_id, selectedAssignment?.class_id, selectedAssignment?.semester_id],
    queryFn: () =>
      api
        .get(`/marks/class/${selectedAssignment.class_id}?semesterId=${selectedAssignment.semester_id}`)
        .then(r => {
          // Filter to only marks for THIS subject
          const all = r.data.data ?? []
          return all.filter(m => m.subject_code === selectedAssignment.code)
        }),
    enabled: !!selectedAssignment?.class_id && !!selectedAssignment?.semester_id && !!selectedAssignment?.code,
  })

  // Build a lookup: student_id string (e.g. "ABC010/26") → score
  // existingMarks is already filtered to this subject only
  const existingScoreByStudentCode = {}
  for (const mark of existingMarks) {
    existingScoreByStudentCode[mark.student_id] = String(mark.score)
  }

  // Check if marks for this subject are already submitted
  // existingMarks is already filtered to this subject
  const isSubmitted = existingMarks.length > 0 && existingMarks.every(m => m.submitted)

  // ── Save marks (create or update one by one) ───────────────────────────────
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!selectedAssignment) throw new Error('No assignment selected')

      const entries = Object.entries(scores).filter(([, v]) => v !== '' && v !== null)
      if (entries.length === 0) throw new Error('Enter at least one score before saving')

      let saved = 0
      let errors = []

      for (const [studentDbId, scoreVal] of entries) {
        const score = parseFloat(scoreVal)
        if (isNaN(score) || score < 0 || score > 100) {
          errors.push(`Invalid score for student ${studentDbId}`)
          continue
        }

        // Check if mark already exists for this student+subject+semester
        const existing = existingMarks.find(
          m =>
            m.subject_code === selectedAssignment.code &&
            enrolledStudents.find(s => s.id === parseInt(studentDbId))?.student_id === m.student_id
        )

        if (existing) {
          // Update existing mark
          await api.put(`/marks/${existing.id}`, { score })
        } else {
          // Create new mark
          await api.post('/marks', {
            studentId:  parseInt(studentDbId),
            subjectId:  selectedAssignment.subject_id,
            semesterId: selectedAssignment.semester_id,
            classId:    selectedAssignment.class_id,
            score,
          })
        }
        saved++
      }

      if (errors.length > 0) throw new Error(errors.join(', '))
      return saved
    },
    onSuccess: (saved) => {
      toast.success(`${saved} mark(s) saved successfully!`)
      qc.invalidateQueries(['existingMarks'])
    },
    onError: (err) => toast.error(err.response?.data?.message || err.message || 'Save failed'),
  })

  // ── Submit marks (lock them) ───────────────────────────────────────────────
  const submitMutation = useMutation({
    mutationFn: () =>
      api.post('/marks/submit', {
        subjectId:  selectedAssignment.subject_id,
        classId:    selectedAssignment.class_id,
        semesterId: selectedAssignment.semester_id,
      }),
    onSuccess: () => {
      toast.success('Marks submitted! They are now locked for review.')
      qc.invalidateQueries(['existingMarks'])
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Submit failed'),
  })

  // ── Helpers ────────────────────────────────────────────────────────────────
  const getScore = (student) => {
    // Priority: local state → existing mark from DB
    if (scores[student.id] !== undefined) return scores[student.id]
    return existingScoreByStudentCode[student.student_id] ?? ''
  }

  const setScore = (studentId, value) => {
    setScores(prev => ({ ...prev, [studentId]: value }))
  }

  const allFilled = enrolledStudents.length > 0 &&
    enrolledStudents.every(s => {
      const v = getScore(s)
      return v !== '' && !isNaN(parseFloat(v))
    })

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">

      {/* ── Header ── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Marks Entry</h1>
          <p className="text-slate-500 text-sm">
            {selectedAssignment
              ? `Grade ${selectedAssignment.grade}${selectedAssignment.section} — ${selectedAssignment.subject} — ${selectedAssignment.year_label} Semester ${selectedAssignment.semester_number}`
              : 'Select an assignment below'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={() => saveMutation.mutate()}
            loading={saveMutation.isPending}
            disabled={!selectedAssignment || isSubmitted}
          >
            <Save size={15} /> Save Draft
          </Button>
          <Button
            onClick={() => {
              if (!allFilled) {
                toast.error('Enter scores for all students before submitting')
                return
              }
              submitMutation.mutate()
            }}
            loading={submitMutation.isPending}
            disabled={!selectedAssignment || isSubmitted}
          >
            <Send size={15} />
            {isSubmitted ? 'Already Submitted' : 'Submit Marks'}
          </Button>
        </div>
      </div>

      {/* ── Assignment Selector ── */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
        <div className="flex items-center gap-2 mb-3">
          <BookOpen size={16} className="text-indigo-500" />
          <p className="text-sm font-semibold text-slate-700">Select Subject Assignment</p>
        </div>

        {loadingAssignments ? (
          <p className="text-sm text-slate-400">Loading your assignments…</p>
        ) : assignments.length === 0 ? (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-700">
            You have no subject assignments yet. Ask the admin to assign you to a subject and class.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {assignments.map((a) => {
              const isSelected = selectedAssignment?.id === a.id
              return (
                <button
                  key={a.id}
                  onClick={() => setSelectedAssignment(a)}
                  className={`text-left p-4 rounded-xl border-2 transition-all ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className={`font-semibold text-sm ${isSelected ? 'text-indigo-700' : 'text-slate-800'}`}>
                        {a.subject}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Grade {a.grade}{a.section} · Sem {a.semester_number}
                      </p>
                      <p className="text-xs text-slate-400">{a.year_label}</p>
                    </div>
                    {/* Show submitted badge only for the currently selected assignment */}
                    {isSelected && (
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${
                        isSubmitted
                          ? 'bg-green-100 text-green-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}>
                        {isSubmitted ? 'Submitted' : 'Pending'}
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Marks Table ── */}
      {selectedAssignment && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">

          {/* Table header info bar */}
          <div className={`px-5 py-3 border-b text-sm font-medium flex items-center justify-between ${
            isSubmitted
              ? 'bg-green-50 border-green-100 text-green-700'
              : 'bg-indigo-50 border-indigo-100 text-indigo-700'
          }`}>
            <span>
              {isSubmitted
                ? '✅ Marks submitted and locked. No further edits allowed.'
                : `Enter scores out of 100. Pass mark = 50. ${enrolledStudents.length} student(s) enrolled.`}
            </span>
            {!isSubmitted && (
              <span className="text-xs text-indigo-500">
                {Object.values(scores).filter(v => v !== '').length} / {enrolledStudents.length} filled
              </span>
            )}
          </div>

          {loadingStudents ? (
            <div className="py-16 text-center text-slate-400">Loading students…</div>
          ) : enrolledStudents.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-slate-400 font-medium">No students enrolled in Grade {selectedAssignment.grade}{selectedAssignment.section}</p>
              <p className="text-slate-400 text-sm mt-1">Ask the admin to enroll students in this class first.</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase">#</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Student Name</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Student ID</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase">
                    Score / 100
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrolledStudents.map((student, i) => {
                  const val    = getScore(student)
                  const num    = parseFloat(val)
                  const status = val === '' ? null : num >= 50 ? 'PASS' : 'FAIL'
                  const isFromDB = existingScoreByStudentCode[student.student_id] !== undefined &&
                                   scores[student.id] === undefined

                  return (
                    <tr key={student.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3 text-slate-400 font-medium">{i + 1}</td>
                      <td className="px-5 py-3 font-medium text-slate-800">{student.full_name}</td>
                      <td className="px-5 py-3 text-slate-500 font-mono text-xs">{student.student_id}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.5"
                            value={val}
                            disabled={isSubmitted}
                            onChange={e => setScore(student.id, e.target.value)}
                            placeholder="0–100"
                            className={`w-24 px-3 py-1.5 rounded-lg border text-sm outline-none transition-colors
                              ${isSubmitted
                                ? 'bg-slate-50 border-slate-200 text-slate-500 cursor-not-allowed'
                                : 'border-slate-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'
                              }`}
                          />
                          {isFromDB && !isSubmitted && (
                            <span className="text-xs text-slate-400 italic">saved</span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        {status && (
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            status === 'PASS'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {status}
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}

          {/* Bottom action bar */}
          {!isSubmitted && enrolledStudents.length > 0 && (
            <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <p className="text-xs text-slate-500">
                Save draft to preserve progress. Submit when all scores are final — <strong>submission locks the marks.</strong>
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => saveMutation.mutate()}
                  loading={saveMutation.isPending}
                >
                  <Save size={13} /> Save
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    if (!allFilled) {
                      toast.error('Fill in all scores before submitting')
                      return
                    }
                    submitMutation.mutate()
                  }}
                  loading={submitMutation.isPending}
                >
                  <Send size={13} /> Submit
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
