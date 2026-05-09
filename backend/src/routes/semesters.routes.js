const router = require('express').Router();
const { query: db } = require('../config/db');
const { authenticate } = require('../middlewares/auth.middleware');
const { success } = require('../utils/apiResponse');

router.use(authenticate);

// GET /api/semesters  — list all semesters with year label
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await db(
      `SELECT s.id, s.semester_number, s.is_current,
              s.start_date, s.end_date,
              ay.year_label, ay.id AS academic_year_id
       FROM semesters s
       JOIN academic_years ay ON ay.id = s.academic_year_id
       ORDER BY ay.year_label DESC, s.semester_number`
    );
    return success(res, rows);
  } catch (err) { next(err); }
});

module.exports = router;
