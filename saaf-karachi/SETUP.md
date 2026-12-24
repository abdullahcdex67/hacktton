# Saaf Pakistan setup

Folders: `public/` (website), `app.js` (API), `server.js` (server start).

Console: https://console.firebase.google.com (project: safe-karachi-c6196)

1. **Authentication** > Sign-in method: enable "Email/Password" and "Google".
2. **Firestore Database** > Create database (production mode).
3. Firestore > **Rules**: paste the text of `firestore.rules`, then Publish.
4. **Project settings > Service accounts > Generate new private key.**
   Name the file `serviceAccountKey.json` and keep it next to `server.js`.
   It is secret: don't send it to anyone or put it on GitHub.
5. Install Node.js (LTS), then run in this folder:

       npm install
       npm start

   Site: http://localhost:3000
6. **Admin**: the email and password are in `admin-config.js`. The account is created when the server starts.

To put it online you need Node.js hosting (for example Render). Add the key there as a secret file,
set `GOOGLE_APPLICATION_CREDENTIALS` to its path, and add that domain under
Authentication > Settings > Authorized domains.

## API
| Method | Path | Who |
|---|---|---|
| GET | /api/reports | everyone |
| POST | /api/reports | logged-in user |
| POST | /api/reports/:id/vote | logged-in user |
| GET | /api/me | logged-in user |
| PATCH | /api/reports/:id | admin |
| DELETE | /api/reports/:id | admin |
