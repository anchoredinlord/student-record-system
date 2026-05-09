const router = require('express').Router();
const { body, param } = require('express-validator');
const ctrl = require('../controllers/students.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');

router.use(authenticate);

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
