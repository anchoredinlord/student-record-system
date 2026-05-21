const router = require('express').Router();
const { body, param } = require('express-validator');
const { query: db } = require('../config/db');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { success, created, notFound } = require('../utils/apiResponse');

router.use(authenticate);

/**
 * POST /api/teacher-subjects
 * Assign a teacher to a subject for a specific class and semester.
 */
router.post('/',
  authorize('admin'),
  [
    body('teacherId').isInt(),
    body('subjectId').isInt(),
    body('classId').isInt(),
    body('semesterId').isInt(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { teacherId, subjectId, classId, semesterId } = req.body

      const { rows } = await db(
        `INSERT INTO teacher_subjects (teacher_id, subject_id, class_id, semester_id)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (teacher_id, subject_id, class_id, semester_id) DO NOTHING
         RETURNING *`,
        [teacherId, subjectId, classId, semesterId]
      )
      return created(res, rows[0] ?? {}, 'Subject assigned to teacher')
    } catch (err) { next(err) }
  }
)

/**
 * GET /api/teacher-subjects?teacherId=
 * List all subject assignments for a teacher.
 * Teachers can fetch their OWN assignments. Admin/homeroom can fetch any.
 */
router.get('/',
  async (req, res, next) => {
    try {
      const { teacherId } = req.query

      // A subject/homeroom teacher fetching their own assignments
      // We resolve their teacher record from their user id
      let resolvedTeacherId = teacherId || null

      if (!resolvedTeacherId && (req.user.role === 'subject_teacher' || req.user.role === 'homeroom_teacher')) {
        const { rows: tr } = await db(
          'SELECT id FROM teachers WHERE user_id = $1', [req.user.id]
        )
        if (tr.length) resolvedTeacherId = tr[0].id
      }

      const { rows } = await db(
        `SELECT ts.id,
                ts.teacher_id,
                ts.subject_id,
                ts.class_id,
                ts.semester_id,
                sub.name AS subject, sub.code,
                c.grade, c.section,
                sem.semester_number, ay.year_label,
                u.full_name AS teacher_name
         FROM teacher_subjects ts
         JOIN subjects sub  ON sub.id = ts.subject_id
         JOIN classes c     ON c.id = ts.class_id
         JOIN semesters sem ON sem.id = ts.semester_id
         JOIN academic_years ay ON ay.id = sem.academic_year_id
         JOIN teachers t    ON t.id = ts.teacher_id
         JOIN users u       ON u.id = t.user_id
         WHERE ($1::int IS NULL OR ts.teacher_id = $1)
         ORDER BY ay.year_label DESC, sem.semester_number, sub.name`,
        [resolvedTeacherId]
      )
      return success(res, rows)
    } catch (err) { next(err) }
  }
)

/**
 * DELETE /api/teacher-subjects/:id
 * Remove a subject assignment.
 */
router.delete('/:id',
  authorize('admin'),
  param('id').isInt(),
  validate,
  async (req, res, next) => {
    try {
      const { rows } = await db(
        'DELETE FROM teacher_subjects WHERE id = $1 RETURNING id',
        [req.params.id]
      )
      if (!rows.length) return notFound(res, 'Assignment not found')
      return success(res, null, 'Assignment removed')
    } catch (err) { next(err) }
  }
)

module.exports = router
