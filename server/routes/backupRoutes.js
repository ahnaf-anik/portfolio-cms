const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { exportCmsBackup, restoreCmsBackup } = require('../controllers/backupController');

router.get('/export', auth, exportCmsBackup);
router.post('/restore', auth, restoreCmsBackup);

module.exports = router;
