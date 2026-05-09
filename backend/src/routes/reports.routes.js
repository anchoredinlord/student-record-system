const router = require('express').Router();
const { body, param } = require('express-validator');
const ctrl = require('../controllers/reports.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');

router.use(authenticate);

router.post('/generate',
  authorize('admin', 'homeroom_teacher'),
  [body('classId').isInt(), body('semesterId').isInt()],
  validate,
  ctrl.generate
);

router.get('/class/:classId',
  authorize('admin', 'homeroom_teacher', 'subject_teacher'),
  param('classId').isInt(),
  validate,
  ctrl.getClassReport
);

router.get('/student/:studentId',
  param('studentId').isInt(),
  validate,
  ctrl.getStudentReport
);

router.post('/publish',
  authorize('admin', 'homeroom_teacher'),
  [body('classId').isInt(), body('semesterId').isInt()],
  validate,
  ctrl.publish
);

router.get('/analytics',
  authorize('admin'),
  ctrl.getAnalytics
);

module.exports = router;
