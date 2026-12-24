const fs = require("fs");
const path = require("path");
const { initializeApp, cert, applicationDefault } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const createApp = require("./app");
const ADMIN = require("./admin-config");

// Service account key: secret. Never share it or put it on GitHub
const keyFile = path.join(__dirname, "serviceAccountKey.json");
if (!fs.existsSync(keyFile) && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error("serviceAccountKey.json not found. See SETUP.md.");
  process.exit(1);
}
initializeApp({ credential: fs.existsSync(keyFile) ? cert(require(keyFile)) : applicationDefault() });

// On start, creates the admin account or resets its password to the one in admin-config.js
async function ensureAdmin() {
  const auth = getAuth();
  try {
    const user = await auth.getUserByEmail(ADMIN.email);
    await auth.updateUser(user.uid, { password: ADMIN.password });
    return user.uid;
  } catch (e) {
    if (e.code !== "auth/user-not-found") throw e;
    return (await auth.createUser({ email: ADMIN.email, password: ADMIN.password })).uid;
  }
}

const port = process.env.PORT || 3000;
ensureAdmin().then(adminUid => {
  createApp({ auth: getAuth(), db: getFirestore(), arrayUnion: FieldValue.arrayUnion, adminUid })
    .listen(port, () => console.log(`Saaf Pakistan: http://localhost:${port}`));
}).catch(e => { console.error("Server did not start:", e.message); process.exit(1); });
