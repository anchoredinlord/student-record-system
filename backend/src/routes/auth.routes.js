const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/auth.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');

router.post('/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty().isLength({ min: 6 }),
  ],
  validate,
  ctrl.login
);

router.post('/register',
  authenticate,
  authorize('admin'),
  [
    body('fullName').notEmpty().withMessage('Full name is required').trim(),
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
    body('roleId')
      .notEmpty().withMessage('Role is required')
      .toInt()
      .isInt({ min: 1 }).withMessage('Valid role is required'),
  ],
  validate,
  ctrl.register
);

router.get('/me', authenticate, ctrl.getMe);

module.exports = router;
