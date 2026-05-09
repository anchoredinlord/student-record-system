const router = require('express').Router();
const { body, param } = require('express-validator');
const ctrl = require('../controllers/subjects.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');

router.use(authenticate);

router.get('/', ctrl.getAll);

router.post('/',
  authorize('admin'),
  [body('name').notEmpty(), body('code').notEmpty()],
  validate,
  ctrl.create
);

router.put('/:id',  authorize('admin'), param('id').isInt(), validate, ctrl.update);
router.delete('/:id', authorize('admin'), param('id').isInt(), validate, ctrl.remove);

module.exports = router;
