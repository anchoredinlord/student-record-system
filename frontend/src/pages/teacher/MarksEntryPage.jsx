import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Save, Send } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../lib/axios'
import Button from '../../components/ui/Button'

// Hardcoded for demo — in production these come from teacher's assignments
const CLASS_ID   = 1
const SEMESTER_ID = 1
const SUBJECT_ID  = 1

export default function MarksEntryPage() {
  const qc = useQueryClient()
  const [scores, setScores] = useState({})

  const { data: students, isLoading } = useQuery({
    queryKey: ['classStudents', CLASS_ID, SEMESTER_ID],
    queryFn: () => api.get(`/marks/class/${CLASS_ID}?semesterId=${SEMESTER_ID}`).then(r => r.data.data),
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      const entries = Object.entries(scores)
      for (const [studentId, score] of entries) {
        await api.post('/marks', {
          studentId: parseInt(studentId),
          subjectId: SUBJECT_ID,
          semesterId: SEMESTER_ID,
          classId: CLASS_ID,
          score: parseFloat(score),
        })
      }
    },
    onSuccess: () => { toast.success('Marks saved!'); qc.invalidateQueries(['classStudents']) },
    onError: (err) => toast.error(err.response?.data?.message || 'Save failed'),
  })

  const submitMutation = useMutation({
    mutationFn: () => api.post('/marks/submit', { subjectId: SUBJECT_ID, classId: CLASS_ID, semesterId: SEMESTER_ID }),
    onSuccess: () => toast.success('Marks submitted for review!'),
    onError: (err) => toast.error(err.response?.data?.message || 'Submit failed'),
  })

  // Unique students from marks data
  const uniqueStudents = students
    ? [...new Map(students.map(m => [m.student_id, m])).values()]
    : []

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Marks Entry</h1>
          <p className="text-slate-500 text-sm">Grade 9A — Mathematics — Semester I</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => saveMutation.mutate()} loading={saveMutation.isPending}>
            <Save size={15} /> Save Draft
          </Button>
          <Button onClick={() => submitMutation.mutate()} loading={submitMutation.isPending}>
            <Send size={15} /> Submit Marks
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-5 py-3 bg-indigo-50 border-b border-indigo-100 text-sm font-medium text-indigo-700">
          Enter scores out of 100. Pass mark = 50.
        </div>
        {isLoading ? (
          <div className="py-16 text-center text-slate-400">Loading students…</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase">#</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Student Name</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase">ID</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Score / 100</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {uniqueStudents.map((s, i) => {
                const val = scores[s.id] ?? ''
                const num = parseFloat(val)
                const status = val === '' ? null : num >= 50 ? 'PASS' : 'FAIL'
                return (
                  <tr key={s.student_id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 text-slate-400">{i + 1}</td>
                    <td className="px-5 py-3 font-medium text-slate-800">{s.student_name}</td>
                    <td className="px-5 py-3 text-slate-500 font-mono text-xs">{s.student_id}</td>
                    <td className="px-5 py-3">
                      <input
                        type="number" min="0" max="100" step="0.5"
                        value={val}
                        onChange={e => setScores(sc => ({ ...sc, [s.id]: e.target.value }))}
                        placeholder="0–100"
                        className="w-24 px-3 py-1.5 rounded-lg border border-slate-200 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                      />
                    </td>
                    <td className="px-5 py-3">
                      {status && (
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold
                          ${status === 'PASS' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {status}
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
              {!uniqueStudents.length && (
                <tr><td colSpan={5} className="py-12 text-center text-slate-400">No students enrolled in this class.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
