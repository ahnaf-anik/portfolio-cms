/**
 * Email Notification Service
 * Handles sending emails via Nodemailer + Gmail SMTP
 * 
 * Required .env variables:
 * - EMAIL_HOST: SMTP host (default: smtp.gmail.com)
 * - EMAIL_PORT: SMTP port (default: 587)
 * - EMAIL_USER: Gmail address
 * - EMAIL_PASS: Gmail App Password (NOT regular password)
 * - CONTACT_RECEIVER: Email to receive contact form messages
 */

const nodemailer = require('nodemailer');

// Initialize transporter
const getTransporter = () => {
    return nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT,
        secure: false, // use TLS
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });
};

/**
 * Send contact form email
 * @param {Object} contactData - { name, email, subject, message }
 * @returns {Promise<Object>} - { success: boolean, message: string }
 */
const sendContactEmail = async (contactData) => {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS || !process.env.CONTACT_RECEIVER) {
        console.warn('Email service not configured. Skipping email send.');
        return { success: true, message: 'Message saved (email service not configured)' };
    }

    try {
        const transporter = getTransporter();
        
        const mailOptions = {
            from: `"Portfolio Contact" <${process.env.EMAIL_USER}>`,
            to: process.env.CONTACT_RECEIVER,
            replyTo: contactData.email, // make it easy to reply directly to sender
            subject: `New Portfolio Contact: ${contactData.subject || 'No Subject'}`,
            html: formatContactEmailHTML(contactData)
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Contact email sent:', info.messageId);
        return { success: true, message: 'Message saved and email sent', info };
    } catch (error) {
        console.error('Email send error:', error.message);
        // Return success anyway - the MongoDB save is more important
        return { 
            success: true, 
            message: 'Message saved (email send failed, but message was saved)',
            emailError: error.message 
        };
    }
};

/**
 * Format contact email HTML
 */
const formatContactEmailHTML = (data) => {
    const timestamp = new Date().toLocaleString();
    return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4f46e5; border-bottom: 2px solid #4f46e5; padding-bottom: 10px;">
            New Contact Form Submission
        </h2>
        
        <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 10px 0;"><strong>Name:</strong> ${escapeHtml(data.name)}</p>
            <p style="margin: 10px 0;"><strong>Email:</strong> ${escapeHtml(data.email)}</p>
            <p style="margin: 10px 0;"><strong>Subject:</strong> ${escapeHtml(data.subject || 'No Subject')}</p>
            <p style="margin: 10px 0;"><strong>Submitted:</strong> ${timestamp}</p>
        </div>

        <div style="background-color: #ffffff; padding: 20px; border-left: 4px solid #4f46e5; margin: 20px 0;">
            <h3 style="color: #0f172a; margin-top: 0;">Message:</h3>
            <p style="color: #64748b; line-height: 1.6; white-space: pre-wrap;">
                ${escapeHtml(data.message)}
            </p>
        </div>

        <div style="border-top: 1px solid #e2e8f0; padding-top: 15px; margin-top: 20px; color: #64748b; font-size: 12px;">
            <p>This is an automated message from your portfolio contact form.</p>
            <p>Reply to ${escapeHtml(data.email)} to respond directly.</p>
        </div>
    </div>
    `;
};

/**
 * Escape HTML to prevent injection
 */
const escapeHtml = (text) => {
    if (!text) return '';
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, (m) => map[m]);
};

module.exports = {
    sendContactEmail,
    getTransporter
};
