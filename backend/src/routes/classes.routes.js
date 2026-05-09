const router = require('express').Router();
const { body, param } = require('express-validator');
const ctrl = require('../controllers/classes.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');

router.use(authenticate);

router.get('/',    authorize('admin', 'homeroom_teacher', 'subject_teacher'), ctrl.getAll);
router.get('/:id', param('id').isInt(), validate, ctrl.getOne);
router.get('/:id/students', param('id').isInt(), validate, ctrl.getStudents);

router.post('/',
  authorize('admin'),
  [body('grade').notEmpty(), body('section').notEmpty(), body('academicYearId').isInt()],
  validate,
  ctrl.create
);

router.put('/:id', authorize('admin'), param('id').isInt(), validate, ctrl.update);

module.exports = router;
