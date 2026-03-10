const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getNotifications, dismissNotification } = require('../controllers/notificationController');

router.get('/', auth, getNotifications);
router.put('/:id/dismiss', auth, dismissNotification);

module.exports = router;
