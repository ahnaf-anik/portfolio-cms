const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { trackProjectPerformance, getProjectPerformanceSummary } = require('../controllers/projectPerformanceController');

router.post('/track', trackProjectPerformance);
router.get('/summary', auth, getProjectPerformanceSummary);

module.exports = router;
