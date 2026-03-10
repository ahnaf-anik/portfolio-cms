# Email System Testing Guide

## Quick Start Testing

### Step 1: Configure Email (if testing email)
1. Edit `.env` file:
   ```env
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your_gmail@gmail.com
   EMAIL_PASS=your_app_password
   CONTACT_RECEIVER=your_gmail@gmail.com
   ```

2. Restart the server:
   ```bash
   npm start
   ```

### Step 2: Test Contact Form Submission
1. Go to your portfolio homepage
2. Scroll to the Contact section
3. Fill out the form:
   - **Name**: Test User
   - **Email**: test@example.com
   - **Subject**: Testing Email System
   - **Message**: This is a test message to verify the email system works.

4. Click "Send Message"

### Step 3: Verify Results

#### ✅ Frontend Verification
- [ ] Loading spinner appears
- [ ] Button shows "Sending..." text
- [ ] Success message displays: "Thank you! Your message has been sent successfully."
- [ ] Form clears after success
- [ ] No console errors

#### ✅ MongoDB Verification
```bash
# Access MongoDB shell
mongosh

# Switch to portfolio database
use portfolio

# Find messages
db.contactmessages.find({}).pretty()
```

Expected output:
```json
{
  "_id": ObjectId("..."),
  "name": "Test User",
  "email": "test@example.com",
  "subject": "Testing Email System",
  "message": "This is a test message to verify the email system works.",
  "createdAt": ISODate("2024-01-01T12:00:00.000Z"),
  "updatedAt": ISODate("2024-01-01T12:00:00.000Z")
}
```

#### ✅ Admin Dashboard Verification
1. Go to `/admin/dashboard.html`
2. Login with admin credentials
3. Click "Messages" in sidebar
4. Your test message should appear in the list

#### ✅ Email Verification (if configured)
1. Check your inbox for email from portfolio
2. Email subject: `New Portfolio Contact: Testing Email System`
3. Email contains:
   - [ ] Sender's name (Test User)
   - [ ] Sender's email (test@example.com)
   - [ ] Subject line
   - [ ] Full message content
   - [ ] Submission timestamp
   - [ ] `Reply-To` header set to the sender's email (so you can hit reply)

### Step 4: Test Error Scenarios

#### Test Missing Fields
1. Remove value from Name field
2. Click "Send Message"
3. Should show: "Name, email, and message are required"

#### Test With Empty Email Config (Optional)
1. Comment out email variables in `.env`
2. Restart server
3. Submit contact form
4. Message should still save to MongoDB
5. Check server logs for: "Email service not configured"

## Automated Testing Script (Optional)

```javascript
// Run in browser console on contact form page

async function testContactForm() {
  const form = document.getElementById('contact-form');
  
  // Fill form
  form.name.value = 'Automated Test';
  form.email.value = 'test@example.com';
  form.subject.value = 'Automated Test ' + new Date().toISOString();
  form.message.value = 'This is an automated test message.';
  
  // Submit
  form.dispatchEvent(new Event('submit'));
}

testContactForm();
```

## Server Logs to Monitor

### Successful Submission
```
Contact email sent: <message-id>
```

### Email Not Configured
```
Email service not configured. Skipping email send.
```

### Email Error (but MongoDB saved)
```
Email send error: <error message>
```

## Checklist

- [ ] Nodemailer installed (`npm list nodemailer`)
- [ ] `.env` has email variables (check with `cat .env`)
- [ ] Server restarted after code changes
- [ ] Contact form submits without errors
- [ ] Message appears in MongoDB
- [ ] Message appears in admin dashboard
- [ ] Email received (if configured)
- [ ] No console errors
- [ ] Public portfolio unchanged
- [ ] Admin dashboard unchanged

## Troubleshooting

### Issue: Form submits but shows error
- Check server logs for errors
- Verify MongoDB connection
- Check email config (even if disabled, shouldn't cause errors)

### Issue: Message in MongoDB but email not received
- Check spam/promotions folder
- Verify .env email variables
- Check Gmail allows "Less secure apps" or use App Passwords
- Check server logs for "Email send error"

### Issue: Server won't start
- Run `npm install` to ensure all dependencies installed
- Check for syntax errors in mail.js
- Verify .env file format

### Issue: Admin dashboard shows old messages only
- Refresh the page
- Check MongoDB connection
- Verify no caching issues

## Support

See `EMAIL_SETUP.md` for detailed setup instructions.
