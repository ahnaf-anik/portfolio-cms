const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const auth = require('../middleware/auth');

const uploadsDir = path.join(__dirname, '..', 'uploads');

const ensureUploadsDir = () => {
    if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
    }
};

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        ensureUploadsDir();
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, unique + path.extname(file.originalname).toLowerCase());
    }
});

const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']);
const CV_MIME_TYPES = new Set([
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]);

const imageUpload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (!IMAGE_MIME_TYPES.has(file.mimetype)) {
            return cb(new Error('Only image files are allowed (jpg, png, webp, gif, svg).'));
        }
        cb(null, true);
    }
});

const cvUpload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (!CV_MIME_TYPES.has(file.mimetype)) {
            return cb(new Error('Only CV files are allowed (pdf, doc, docx).'));
        }
        cb(null, true);
    }
});

const sendUploadedPath = (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No file provided' });
    const publicPath = `/uploads/${req.file.filename}`;
    res.json({ path: publicPath });
};

router.post('/', auth, (req, res, next) => {
    imageUpload.single('file')(req, res, (err) => {
        if (err) return next(err);
        sendUploadedPath(req, res);
    });
});

router.post('/cv', auth, (req, res, next) => {
    cvUpload.single('file')(req, res, (err) => {
        if (err) return next(err);
        sendUploadedPath(req, res);
    });
});

router.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ message: 'File too large.' });
        }
        return res.status(400).json({ message: err.message });
    }

    if (err) {
        return res.status(400).json({ message: err.message || 'Upload failed' });
    }

    next();
});

module.exports = router;
