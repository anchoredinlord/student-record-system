const router = require('express').Router();
const { body, param } = require('express-validator');
const ctrl = require('../controllers/students.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');

router.use(authenticate);

// GET /api/students/me — any student fetches their own profile + current enrollment
// Must be defined BEFORE /:id to avoid route conflict
router.get('/me', async (req, res, next) => {
  try {
    const { query: db } = require('../config/db');
    const { success, notFound } = require('../utils/apiResponse');

    const { rows } = await db(
      `SELECT s.id, s.student_id, s.gender, s.date_of_birth, s.phone, s.address,
              u.full_name, u.email, u.is_active,
              c.grade, c.section, c.id AS class_id,
              se.semester_id,
              ay.year_label,
              sem.semester_number,
              sem.is_current AS semester_is_current
       FROM students s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN student_enrollments se ON se.student_id = s.id
       LEFT JOIN classes c   ON c.id = se.class_id
       LEFT JOIN semesters sem ON sem.id = se.semester_id
       LEFT JOIN academic_years ay ON ay.id = sem.academic_year_id
       WHERE s.user_id = $1
       ORDER BY sem.is_current DESC NULLS LAST, ay.year_label DESC, sem.semester_number DESC
       LIMIT 1`,
      [req.user.id]
    );
    if (!rows.length) return notFound(res, 'Student profile not found');
    return success(res, rows[0]);
  } catch (err) { next(err); }
});

router.get('/',
  authorize('admin', 'homeroom_teacher', 'subject_teacher'),
  ctrl.getAll
);

router.get('/:id',
  param('id').isInt(),
  validate,
  ctrl.getOne
);

router.post('/',
  authorize('admin'),
  [
    body('userId').isInt(),
    body('studentId').notEmpty().trim(),
    body('gender').isIn(['M', 'F']),
  ],
  validate,
  ctrl.create
);

router.put('/:id',
  authorize('admin'),
  param('id').isInt(),
  validate,
  ctrl.update
);

router.delete('/:id',
  authorize('admin'),
  param('id').isInt(),
  validate,
  ctrl.remove
);

module.exports = router;
