// Firebase setup. This config is public; firestore.rules protect the data.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
export * from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

const app = initializeApp({
  apiKey: "AIzaSyBBWSc1vojG6q0cV5ONLFOYw5FtVi4mweo",
  authDomain: "safe-karachi-c6196.firebaseapp.com",
  projectId: "safe-karachi-c6196",
  storageBucket: "safe-karachi-c6196.firebasestorage.app",
  messagingSenderId: "1019245048523",
  appId: "1:1019245048523:web:6010892b4d65241e2e214e",
  measurementId: "G-T3WSC98JGS"
});
export const auth = getAuth(app);

// Ad blockers may block Analytics, so it loads separately
import("https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js")
  .then(a => a.getAnalytics(app)).catch(() => {});
