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

module.exports = router;
