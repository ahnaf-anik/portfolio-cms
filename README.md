# Dynamic Portfolio Application

This repository is a converted full-stack portfolio application built from an existing static site. The frontend design, animations and layout remain unchanged while the data is now managed via a Node.js/Express backend with MongoDB.

## Structure
```
portfolio/
  client/                 # original static frontend
    index.html
    styles.css
    script.js
    assets/
    projects/
    results/
    admin/                # admin panel UI
      login.html
      dashboard.html
      admin.css
      admin.js
  server/                 # backend code
    config/
      db.js
    controllers/
    middleware/
    models/
    routes/
      uploadRoutes.js
    uploads/              # saved files
    seeds/
      seed.js
    server.js
  .env
  package.json
  README.md
```

## Prerequisites
- Node.js (>=14)
- npm
- MongoDB Atlas URI or local MongoDB

## Setup
1. Clone repository and navigate to the root directory.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the root with the following variables:
   ```env
   PORT=5000
   MONGODB_URI=<your-mongo-uri>
   JWT_SECRET=some_secret_key
   ADMIN_EMAIL=admin@example.com
   ADMIN_PASSWORD=somepassword
   # Optional email notification settings for contact form
   EMAIL_HOST=smtp.gmail.com        # SMTP host (Gmail default)
   EMAIL_PORT=587                   # SMTP port (587 for TLS)
   EMAIL_USER=your_gmail@gmail.com  # Gmail address used to send notifications
   EMAIL_PASS=<16-char-app-password> # Gmail App Password (not your regular password)
   CONTACT_RECEIVER=your_gmail@gmail.com # Address to receive contact emails
   ```
   The email settings are optional; if they are omitted the site will still save contact messages in MongoDB, but no email will be sent.
   Replace values accordingly.
4. Seed the database with initial data:
   ```bash
   node server/seeds/seed.js
   ```
   This will also create the default admin user from env vars.

## Running the Application
```bash
npm start
# or
node server/server.js
```
The server will serve the client files and expose APIs. Visit `http://localhost:5000` for public portfolio.

### Admin Panel
- Visit `http://localhost:5000/admin/login.html`
- Login with the credentials from `.env`.
- Manage profile (including uploading profile image), skills, projects, education, experience, view messages.
- Use the Upload button when editing projects to upload cover images.

## Development Notes
- Data fetching in `client/script.js` uses `/api/*` endpoints.
- API routes are implemented in `server/routes` with controllers for each model.
- JWT authentication protects all write endpoints and the messages retrieval.
- Uploaded files are stored in `server/uploads` and served at `/uploads/*`.

## Build & Deployment
- Ensure environment variables are set in production.
- Build step is not required; static client files are served by Express.
- For production, consider adding process manager (pm2) and HTTPS.

## Manual Steps
- Add any profile/project images into the `client/assets` or upload via admin panel.
- Optionally adjust design via `client/styles.css`.

## Summary of Changes
- Converted static data (CONFIG object) into MongoDB models and seed script.
- Implemented complete Node/Express backend with RESTful APIs.
- Added email notification system for contact form using Nodemailer (optional via `.env`).
- Added JWT-based admin authentication and protected routes.
- Created admin panel for managing portfolio content with CRUD operations and file uploads.
- Refactored frontend (`script.js`) to fetch dynamic data and submit contact form to backend.
- Preserved the existing UI, animations and styles; minimal modifications to HTML/CSS.
- Added environment configuration, upload handling, seeding, and documentation.

Enjoy your dynamic portfolio! Feel free to customize further or add features.