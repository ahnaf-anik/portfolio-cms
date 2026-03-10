const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
    incrementVisitorCount,
    getVisitorCount,
    trackVisit,
    getVisitorAnalytics
} = require('../controllers/visitorController');

router.get('/', getVisitorCount);
router.post('/increment', incrementVisitorCount);
router.post('/track', trackVisit);
router.get('/analytics', auth, getVisitorAnalytics);

module.exports = router;
