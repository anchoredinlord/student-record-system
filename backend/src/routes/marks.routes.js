const router = require('express').Router();
const { body, param } = require('express-validator');
const ctrl = require('../controllers/marks.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');

router.use(authenticate);

router.get('/class/:classId',
  authorize('admin', 'homeroom_teacher', 'subject_teacher'),
  param('classId').isInt(),
  validate,
  ctrl.getByClass
);

router.get('/student/:studentId',
  param('studentId').isInt(),
  validate,
  ctrl.getByStudent
);

router.post('/',
  authorize('admin', 'subject_teacher', 'homeroom_teacher'),
  [
    body('studentId').isInt(),
    body('subjectId').isInt(),
    body('semesterId').isInt(),
    body('classId').isInt(),
    body('score').isFloat({ min: 0, max: 100 }),
  ],
  validate,
  ctrl.create
);

router.put('/:id',
  authorize('admin', 'subject_teacher', 'homeroom_teacher'),
  [
    param('id').isInt(),
    body('score').isFloat({ min: 0, max: 100 }),
  ],
  validate,
  ctrl.update
);

router.post('/submit',
  authorize('admin', 'subject_teacher', 'homeroom_teacher'),
  [
    body('subjectId').isInt(),
    body('classId').isInt(),
    body('semesterId').isInt(),
  ],
  validate,
  ctrl.submit
);

// DELETE /api/marks/:id — delete a single mark (only before submission, admin or entering teacher)
router.delete('/:id',
  authorize('admin', 'subject_teacher', 'homeroom_teacher'),
  param('id').isInt(),
  validate,
  async (req, res, next) => {
    try {
      const { query: db } = require('../config/db');
      const { success, notFound, forbidden, badRequest } = require('../utils/apiResponse');

      const { rows } = await db('SELECT * FROM marks WHERE id = $1', [req.params.id]);
      if (!rows.length) return notFound(res, 'Mark not found');
      if (rows[0].submitted) return badRequest(res, 'Cannot delete a submitted mark');

      // Subject teachers can only delete marks they entered
      if (req.user.role === 'subject_teacher') {
        const { rows: t } = await db('SELECT id FROM teachers WHERE user_id = $1', [req.user.id]);
        if (!t.length || rows[0].entered_by !== t[0].id) {
          return forbidden(res, 'You can only delete marks you entered');
        }
      }

      await db('DELETE FROM marks WHERE id = $1', [req.params.id]);
      return success(res, null, 'Mark deleted');
    } catch (err) { next(err); }
  }
);

module.exports = router;
