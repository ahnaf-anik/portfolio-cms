const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const getConfiguredAdminCredentials = () => {
    const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = String(process.env.ADMIN_PASSWORD || '');
    const jwtSecret = String(process.env.JWT_SECRET || '').trim();
    return { email, password, jwtSecret };
};

const buildAuthVersion = (email, password) => crypto
    .createHash('sha256')
    .update(`${email}:${password}`)
    .digest('hex');

module.exports = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'No token provided' });
    }

    const { email, password, jwtSecret } = getConfiguredAdminCredentials();
    if (!email || !password || !jwtSecret) {
        return res.status(500).json({
            message: 'Admin authentication is not configured. Set ADMIN_EMAIL, ADMIN_PASSWORD, and JWT_SECRET in .env and restart the server.'
        });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, jwtSecret);
        const expectedAuthVersion = buildAuthVersion(email, password);

        if (decoded.email !== email || decoded.authVersion !== expectedAuthVersion) {
            return res.status(401).json({ message: 'Token invalid or expired' });
        }

        req.admin = {
            id: email,
            email
        };
        next();
    } catch (err) {
        return res.status(401).json({ message: 'Token invalid or expired' });
    }
};
