// API routes. server.js provides auth and db.
const express = require("express");
const path = require("path");
const { rateLimit } = require("express-rate-limit");

const TYPES = ["Standing water", "Blocked sewer", "Broken pipe", "Open manhole", "No water supply"];
const text = (v, max) => typeof v === "string" && v.trim().length <= max;

module.exports = function createApp({ auth, db, arrayUnion, adminUid }) {
  const app = express();
  app.use(express.json({ limit: "300kb" }));
  app.use(express.static(path.join(__dirname, "public")));

  // Set req.user if there is a token
  app.use("/api", async (req, res, next) => {
    const token = (req.headers.authorization || "").replace(/^Bearer /, "");
    if (!token) return next();
    try { req.user = await auth.verifyIdToken(token); }
    catch { return res.status(401).json({ error: "Please log in again." }); }
    next();
  });

  const loggedIn = (req, res, next) =>
    req.user ? next() : res.status(401).json({ error: "Please log in first." });
  const isAdmin = uid => uid === adminUid;
  const adminOnly = (req, res, next) =>
    isAdmin(req.user.uid) ? next() : res.status(403).json({ error: "Admin only." });
  const report = id => db.collection("reports").doc(id);
  const find = async (req, res, next) =>
    (await report(req.params.id).get()).exists ? next() : res.status(404).json({ error: "Report not found." });
  // A user can send at most 10 reports in 10 minutes
  const postLimit = rateLimit({ windowMs: 10 * 60 * 1000, limit: 10, keyGenerator: req => req.user.uid,
    message: { error: "Too many reports. Please try again later." } });

  app.get("/api/me", loggedIn, (req, res) => res.json({ admin: isAdmin(req.user.uid) }));

  app.get("/api/reports", async (req, res) => {
    const q = await db.collection("reports").orderBy("time", "desc").limit(200).get();
    // User IDs are never sent out
    res.json(q.docs.map(d => {
      const { by, voters = [], ...r } = d.data();
      const uid = req.user?.uid;
      return { ...r, id: d.id, v: 1 + voters.length, mine: by === uid, voted: voters.includes(uid) };
    }));
  });

  app.post("/api/reports", loggedIn, postLimit, async (req, res) => {
    const { type, area, note = "", img = "" } = req.body || {};
    const ok = TYPES.includes(type) && text(area, 80) && area.trim() && text(note, 200) &&
      typeof img === "string" && img.length < 200000 &&
      (img === "" || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(img));
    if (!ok) return res.status(400).json({ error: "The form details are not valid." });
    const doc = await db.collection("reports").add({
      by: req.user.uid, type, area: area.trim(), note: note.trim(), img, time: Date.now(), s: 0, voters: [] });
    res.status(201).json({ id: doc.id });
  });

  app.post("/api/reports/:id/vote", loggedIn, find, async (req, res) => {
    const snap = await report(req.params.id).get();
    if (snap.data().by !== req.user.uid)
      await report(req.params.id).update({ voters: arrayUnion(req.user.uid) });
    res.json({ ok: true });
  });

  app.patch("/api/reports/:id", loggedIn, adminOnly, find, async (req, res) => {
    const s = req.body?.s;
    if (![0, 1, 2].includes(s)) return res.status(400).json({ error: "Invalid status." });
    await report(req.params.id).update({ s });
    res.json({ ok: true });
  });

  app.delete("/api/reports/:id", loggedIn, adminOnly, find, async (req, res) => {
    await report(req.params.id).delete();
    res.json({ ok: true });
  });

  app.use((err, req, res, next) => {
    if (!err.status) console.error(err);
    res.status(err.status || 500).json({ error: "Something went wrong on the server." });
  });
  return app;
};
