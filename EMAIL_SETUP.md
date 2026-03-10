# Email Notification System for Contact Form

## Overview
This portfolio now includes an automated email notification system. When a user submits the contact form, the message is:
1. Saved to MongoDB (primary storage)
2. Sent via email to your inbox (notification)
3. Displayed in the admin dashboard Messages section

## Setup Instructions

### 1. Generate Gmail App Password
Since the system uses Gmail SMTP, you need to create an **App Password** (not your regular Gmail password):

1. Go to: https://myaccount.google.com/apppasswords
2. Select "Mail" and "Windows Computer" (or your device)
3. Google will generate a 16-character password
4. Copy this password

### 2. Update .env File
Fill in these values in your `.env` file:

```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_16_char_app_password
CONTACT_RECEIVER=your_gmail@gmail.com
```

**Important Note:**
- `EMAIL_USER`: Your Gmail address
- `EMAIL_PASS`: The 16-char App Password (with spaces removed)
- `CONTACT_RECEIVER`: Email address to receive contact form notifications

### 3. Security Best Practices
- ✅ Never commit `.env` file to Git
- ✅ Never share APP_PASSWORD publicly
- ✅ Only admins should have access to `.env`
- ✅ Review Gmail security settings periodically
- ✅ Use 2FA on your Gmail account

## How It Works

### Frontend (No changes to user experience)
- User fills out contact form
- Clicks "Send Message"
- Button shows "Sending..." state
- Success/error message displays
- Form resets on success

### Backend Process
1. Receive contact form POST request
2. Validate required fields (name, email, message)
3. Save message to MongoDB
4. Send email notification asynchronously
5. Return success response to frontend

### Email Notification
Each contact form submission sends a formatted email with:
- Sender's name, email, and subject
- Full message content
- Submission timestamp
- Reply-to information

### Error Handling
- If email sending fails: MongoDB save is preserved (no data loss)
- If MongoDB save fails: Error response returns to frontend
- Email errors don't block the response (non-blocking)

## Admin Dashboard
The Messages section in `/admin/dashboard.html` displays all saved messages and is unaffected by email changes.

## Testing

### Test Email Sending
1. Fill out contact form on your portfolio
2. Submit the form
3. Check:
   - ✅ Success message appears in frontend
   - ✅ Message appears in admin dashboard
   - ✅ Email arrives in your inbox

### Verify MongoDB
```javascript
db.contactmessages.find({}).pretty()
```

## Troubleshooting

### Email Not Received
- [ ] Verify `.env` variables are set correctly
- [ ] Check Gmail App Passwords settings
- [ ] Gmail account has 2FA enabled
- [ ] Check spam/promotions folder
- [ ] Check server logs for errors

### SMTP Connection Error
- [ ] Verify `EMAIL_USER` and `EMAIL_PASS` are correct
- [ ] Ensure Gmail 2FA is enabled (required for App Passwords)
- [ ] Connection credentials are correct

### Email Service Disabled
If email variables are not set in `.env`, the system automatically:
- Skips email sending
- Still saves message to MongoDB
- Returns success response
- Logs warning to console

## Dependencies
- **nodemailer**: ^6.x (email sending via SMTP)
- Existing: express, mongoose, dotenv, etc.

## Files Created/Modified
- `server/utils/mail.js` - Email utility service
- `server/controllers/contactController.js` - Updated to send emails
- `.env` - Added email configuration variables
- `package.json` - Added nodemailer dependency

## Future Enhancements
- [ ] Email templates with branding
- [ ] Automated confirmation email to sender
- [ ] Rate limiting on contact form
- [ ] Email queue for reliability
- [ ] Admin settings panel for email config
