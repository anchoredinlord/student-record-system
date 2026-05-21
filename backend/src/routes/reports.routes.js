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

// Admin: summary of ALL classes for a semester
router.get('/all-classes',
  authorize('admin'),
  ctrl.getAllClassReports
);

// Per-class detailed report (admin, homeroom, subject teacher)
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

// Admin utility: fix marks saved with wrong class_id
router.post('/fix-marks-class',
  authorize('admin'),
  [body('classId').isInt(), body('semesterId').isInt()],
  validate,
  ctrl.fixMarksClass
);

router.get('/analytics',
  authorize('admin'),
  ctrl.getAnalytics
);

module.exports = router;
