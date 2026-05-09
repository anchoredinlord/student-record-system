const router = require('express').Router();
const { body, param } = require('express-validator');
const ctrl = require('../controllers/teachers.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');

router.use(authenticate);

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
