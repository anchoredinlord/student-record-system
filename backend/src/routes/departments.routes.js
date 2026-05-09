const router = require('express').Router();
const { body } = require('express-validator');
const { query: db } = require('../config/db');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { success, created } = require('../utils/apiResponse');

router.use(authenticate);

// GET /api/departments
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await db(
      `SELECT d.id, d.name,
              COUNT(t.id) AS teacher_count
       FROM departments d
       LEFT JOIN teachers t ON t.department_id = d.id
       GROUP BY d.id
       ORDER BY d.name`
    );
    return success(res, rows);
  } catch (err) { next(err); }
});

// POST /api/departments  (admin only)
router.post('/',
  authorize('admin'),
  [body('name').notEmpty().trim()],
  validate,
  async (req, res, next) => {
    try {
      const { rows } = await db(
        'INSERT INTO departments (name) VALUES ($1) RETURNING *',
        [req.body.name]
      );
      return created(res, rows[0], 'Department created');
    } catch (err) { next(err); }
  }
);

module.exports = router;
