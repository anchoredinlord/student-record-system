const router = require('express').Router();
const { body, param } = require('express-validator');
const ctrl = require('../controllers/teachers.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');

router.use(authenticate);

// GET /api/teachers/me — any teacher fetches their own profile + stats
router.get('/me', async (req, res, next) => {
  try {
    const { query: db } = require('../config/db');
    const { success, notFound } = require('../utils/apiResponse');

    const { rows } = await db(
      `SELECT t.id, t.employee_code, t.phone,
              u.full_name, u.email, u.is_active,
              d.name AS department,
              r.name AS role,
              COUNT(DISTINCT ts.subject_id) AS subjects_count,
              COUNT(DISTINCT ts.class_id)   AS classes_count
       FROM teachers t
       JOIN users u            ON u.id = t.user_id
       JOIN roles r            ON r.id = u.role_id
       LEFT JOIN departments d ON d.id = t.department_id
       LEFT JOIN teacher_subjects ts ON ts.teacher_id = t.id
       WHERE t.user_id = $1
       GROUP BY t.id, u.full_name, u.email, u.is_active, d.name, r.name`,
      [req.user.id]
    );
    if (!rows.length) return notFound(res, 'Teacher profile not found');
    return success(res, rows[0]);
  } catch (err) { next(err); }
});

router.get('/',    authorize('admin', 'homeroom_teacher'), ctrl.getAll);
router.get('/:id', param('id').isInt(), validate, ctrl.getOne);
router.get('/:id/subjects', param('id').isInt(), validate, ctrl.getSubjects);

router.post('/',
  authorize('admin'),
  [body('userId').isInt(), body('employeeCode').notEmpty()],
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
