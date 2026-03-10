const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getRecentActivityLogs } = require('../controllers/activityLogController');

router.get('/', auth, getRecentActivityLogs);

module.exports = router;
