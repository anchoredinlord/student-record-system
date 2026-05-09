const router = require('express').Router();
const { body } = require('express-validator');
const { query: dbQuery } = require('../config/db');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { success, created } = require('../utils/apiResponse');

router.use(authenticate);

// GET /api/enrollments?classId=&semesterId=
router.get('/', authorize('admin', 'homeroom_teacher'), async (req, res, next) => {
  try {
    const { classId, semesterId } = req.query;
    const { rows } = await dbQuery(
      `SELECT se.*, s.student_id, u.full_name, u.email
       FROM student_enrollments se
       JOIN students s ON s.id = se.student_id
       JOIN users u    ON u.id = s.user_id
       WHERE ($1::int IS NULL OR se.class_id = $1)
         AND ($2::int IS NULL OR se.semester_id = $2)
       ORDER BY u.full_name`,
      [classId || null, semesterId || null]
    );
    return success(res, rows);
  } catch (err) { next(err); }
});

// POST /api/enrollments
router.post('/',
  authorize('admin'),
  [body('studentId').isInt(), body('classId').isInt(), body('semesterId').isInt()],
  validate,
  async (req, res, next) => {
    try {
      const { studentId, classId, semesterId } = req.body;
      const { rows } = await dbQuery(
        `INSERT INTO student_enrollments (student_id, class_id, semester_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (student_id, semester_id) DO UPDATE SET class_id = $2
         RETURNING *`,
        [studentId, classId, semesterId]
      );
      return created(res, rows[0], 'Student enrolled');
    } catch (err) { next(err); }
  }
);

module.exports = router;
