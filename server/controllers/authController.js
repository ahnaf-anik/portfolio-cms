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

const safeEqualString = (left, right) => {
    const leftBuffer = Buffer.from(String(left));
    const rightBuffer = Buffer.from(String(right));
    if (leftBuffer.length !== rightBuffer.length) return false;
    return crypto.timingSafeEqual(leftBuffer, rightBuffer);
};

exports.login = async (req, res) => {
    const submittedEmail = String(req.body.email || '').trim().toLowerCase();
    const submittedPassword = String(req.body.password || '');

    if (!submittedEmail || !submittedPassword) {
        return res.status(400).json({ message: 'Email and password required' });
    }

    const { email, password, jwtSecret } = getConfiguredAdminCredentials();

    if (!email || !password || !jwtSecret) {
        return res.status(500).json({
            message: 'Admin authentication is not configured. Set ADMIN_EMAIL, ADMIN_PASSWORD, and JWT_SECRET in .env and restart the server.'
        });
    }

    const emailMatches = safeEqualString(submittedEmail, email);
    const passwordMatches = safeEqualString(submittedPassword, password);

    if (!emailMatches || !passwordMatches) {
        return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
        {
            id: email,
            email,
            authVersion: buildAuthVersion(email, password)
        },
        jwtSecret,
        { expiresIn: '1d' }
    );

    return res.json({ token });
};
