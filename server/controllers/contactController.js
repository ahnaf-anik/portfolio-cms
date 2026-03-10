const ContactMessage = require('../models/ContactMessage');
const { sendContactEmail } = require('../utils/mail');
const { createNotification } = require('../utils/notificationService');

const isValidEmail = (email = '') => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

exports.submitMessage = async (req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim();
    const subject = String(req.body.subject || '').trim();
    const message = String(req.body.message || '').trim();

    if (!name || !email || !message) {
        return res.status(400).json({ message: 'Name, email, and message are required' });
    }

    if (!isValidEmail(email)) {
        return res.status(400).json({ message: 'A valid email address is required' });
    }

    try {
        // Save to MongoDB
        const msg = new ContactMessage({ name, email, subject, message });
        await msg.save();
        await createNotification({
            type: 'new_message',
            title: 'New Message Received',
            message: `${name} sent a new message${subject ? `: ${subject}` : ''}`,
            entityType: 'message',
            entityId: msg._id
        });

        // Send email notification asynchronously (don't block the response)
        sendContactEmail({ name, email, subject, message })
            .then(result => {
                if (result.emailError) {
                    // email failed but save succeeded
                    console.error('Email send error after save:', result.emailError);
                } else {
                    console.log('Email notification result:', result.message);
                }
            })
            .catch(err => {
                // unexpected failure from sendContactEmail itself
                console.error('Email send failed after save:', err);
            });

        res.status(201).json({ message: 'Message received and saved successfully' });
    } catch (err) {
        console.error('Submit contact error', err);
        res.status(500).json({ message: 'Server error' });
    }
};
