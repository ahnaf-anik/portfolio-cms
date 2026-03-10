const express = require('express');
const router = express.Router();

router.get('/public', (req, res) => {
    res.json({
        analyticsId: process.env.GA_MEASUREMENT_ID || ''
    });
});

module.exports = router;
