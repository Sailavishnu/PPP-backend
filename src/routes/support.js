const router   = require('express').Router();
const ctrl     = require('../controllers/supportController');
const protect  = require('../middleware/auth');
const validate = require('../middleware/validate');
const limits   = require('../middleware/rateLimit');
const S        = require('../schemas/support');

router.use(protect);

router.get ('/', ctrl.getMyTickets);
router.post('/', limits.write, validate(S.createTicket), ctrl.createTicket);

module.exports = router;
