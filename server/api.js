import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { MongoClient, ObjectId } from "mongodb";
import { allTitles } from "../src/data/catalog.js";

const titleIds = new Set(allTitles.map((item) => item.id));
const cookieName = "bingeo_session";
const sessionLength = 30 * 24 * 60 * 60 * 1000;
const attempts = new Map();

const hashPassword = (password) => {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`;
};

const verifyPassword = (password, stored) => {
  const [method, salt, hash] = stored?.split(":") || [];
  if (method !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, Buffer.from(salt, "hex"), expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
};

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
};

const readBody = async (req) => {
  let text = "";
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 65536) throw Object.assign(new Error("Request too large"), { status: 413 });
  }
  try { return JSON.parse(text || "{}"); }
  catch { throw Object.assign(new Error("Invalid JSON"), { status: 400 }); }
};

const publicUser = (user) => ({
  id: user._id.toString(), email: user.email, displayName: user.displayName || "", role: user.role || "user",
  signedInAt: user.createdAt?.getTime(),
  myList: user.myList || [], watchProgress: user.watchProgress || {}, watchHistory: user.watchHistory || {},
});

const validActivity = ({ myList, watchProgress, watchHistory }) => {
  if (!Array.isArray(myList) || myList.length > 100 || myList.some((id) => !titleIds.has(id))) return false;
  if (!watchProgress || typeof watchProgress !== "object" || Array.isArray(watchProgress)) return false;
  if (!watchHistory || typeof watchHistory !== "object" || Array.isArray(watchHistory)) return false;
  if (Object.keys(watchProgress).length > 100 || Object.keys(watchHistory).length > 100) return false;
  for (const [id, value] of Object.entries(watchProgress)) {
    if (!titleIds.has(Number(id)) || !value || typeof value !== "object" ||
      !Number.isFinite(value.percent) || value.percent < 0 || value.percent > 100) return false;
  }
  for (const [id, value] of Object.entries(watchHistory)) {
    if (!titleIds.has(Number(id)) || !value || typeof value !== "object" ||
      !Number.isFinite(value.lastWatchedAt) || value.lastWatchedAt < 0) return false;
  }
  return true;
};

export function createApi({ MONGODB_URI, MONGODB_DB = "bingeo" }) {
  if (!MONGODB_URI) throw new Error("MONGODB_URI is required for the API");
  const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  let database;
  const db = async () => {
    if (!database) {
      await client.connect();
      database = client.db(MONGODB_DB);
      await Promise.all([
        database.collection("users").createIndex({ email: 1 }, { unique: true }),
        database.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      ]);
    }
    return database;
  };

  return async (req, res, next) => {
    try {
      const path = new URL(req.url, "http://localhost").pathname;
      const method = req.method;
      if (!["GET", "POST", "PUT", "PATCH"].includes(method)) return send(res, 405, { error: "Method not allowed" });
      if (method !== "GET") {
        const origin = req.headers.origin;
        const host = req.headers["x-forwarded-host"] || req.headers.host;
        if (origin && new URL(origin).host !== host) return send(res, 403, { error: "Invalid origin" });
        if (req.headers["sec-fetch-site"] === "cross-site") return send(res, 403, { error: "Invalid origin" });
      }
      const database = await db();
      const users = database.collection("users");
      const sessions = database.collection("sessions");
      const token = req.headers.cookie?.split("; ").find((item) => item.startsWith(`${cookieName}=`))?.split("=")[1];
      const session = token && await sessions.findOne({ tokenHash: createHash("sha256").update(token).digest("hex"), expiresAt: { $gt: new Date() } });
      const user = session && await users.findOne({ _id: session.userId });

      if (path === "/auth" && method === "POST") {
        const body = await readBody(req);
        const email = String(body.email || "").trim().toLowerCase();
        const password = body.password;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
          typeof password !== "string" || password.length < 8 || password.length > 128) return send(res, 400, { error: "Enter a valid email and a password of at least 8 characters." });
        const key = req.socket.remoteAddress || "unknown";
        const recent = (attempts.get(key) || []).filter((time) => Date.now() - time < 900000);
        if (recent.length >= 10) return send(res, 429, { error: "Try again later." });
        attempts.set(key, [...recent, Date.now()]);
        let account = await users.findOne({ email });
        if (account && !verifyPassword(password, account.passwordHash)) {
          return send(res, 401, { error: "Invalid email or password." });
        }
        if (!account) {
          const now = new Date();
          const draft = { email, displayName: email.split("@")[0], role: "user", passwordHash: hashPassword(password),
            myList: [], watchProgress: {}, watchHistory: {}, createdAt: now, updatedAt: now };
          try { const result = await users.insertOne(draft); account = { ...draft, _id: result.insertedId }; }
          catch (error) { if (error.code === 11000) return send(res, 409, { error: "Account already exists. Sign in again." }); throw error; }
        }
        const newToken = randomBytes(32).toString("hex");
        await sessions.insertOne({ userId: account._id, tokenHash: createHash("sha256").update(newToken).digest("hex"), expiresAt: new Date(Date.now() + sessionLength) });
        const secure = req.socket.encrypted || req.headers["x-forwarded-proto"] === "https";
        res.setHeader("Set-Cookie", `${cookieName}=${newToken}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sessionLength / 1000}${secure ? "; Secure" : ""}`);
        return send(res, 200, { user: publicUser(account) });
      }
      if (path === "/me" && method === "GET") return user ? send(res, 200, { user: publicUser(user) }) : send(res, 401, { error: "Sign in required" });
      if (path === "/logout" && method === "POST") {
        if (session) await sessions.deleteOne({ _id: session._id });
        res.setHeader("Set-Cookie", `${cookieName}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);
        return send(res, 200, { ok: true });
      }
      if (!user) return send(res, 401, { error: "Sign in required" });
      if (path === "/me" && method === "PATCH") {
        const body = await readBody(req);
        const displayName = String(body.displayName || "").trim().replace(/\s+/g, " ");
        if (!displayName || displayName.length > 40) return send(res, 400, { error: "Enter a name under 40 characters." });
        await users.updateOne({ _id: user._id }, { $set: { displayName, updatedAt: new Date() } });
        return send(res, 200, { user: publicUser({ ...user, displayName }) });
      }
      if (path === "/me/activity" && method === "PUT") {
        const body = await readBody(req);
        if (body.ownerId !== user._id.toString()) return send(res, 403, { error: "Wrong account" });
        if (!validActivity(body)) return send(res, 400, { error: "Invalid activity" });
        await users.updateOne({ _id: user._id }, { $set: { myList: body.myList, watchProgress: body.watchProgress, watchHistory: body.watchHistory, updatedAt: new Date() } });
        return send(res, 200, { ok: true });
      }
      if (path === "/admin/users" && method === "GET" && user.role === "admin") {
        const list = await users.find({}, { projection: { passwordHash: 0 } }).sort({ createdAt: -1 }).limit(500).toArray();
        return send(res, 200, { users: list.map(publicUser) });
      }
      if (path.startsWith("/admin/users/") && user.role === "admin") {
        const id = path.slice("/admin/users/".length);
        if (!ObjectId.isValid(id)) return send(res, 400, { error: "Invalid user" });
        const account = await users.findOne({ _id: new ObjectId(id) });
        if (!account) return send(res, 404, { error: "User not found" });
        if (method === "GET") return send(res, 200, { user: publicUser(account) });
        if (method === "PATCH") {
          const body = await readBody(req);
          const displayName = String(body.displayName || "").trim().replace(/\s+/g, " ");
          if (!displayName || displayName.length > 40) return send(res, 400, { error: "Enter a name under 40 characters." });
          await users.updateOne({ _id: account._id }, { $set: { displayName, updatedAt: new Date() } });
          return send(res, 200, { user: publicUser({ ...account, displayName }) });
        }
      }
      return send(res, 404, { error: "Not found" });
    } catch (error) {
      if (error.status) return send(res, error.status, { error: error.message });
      console.error("API error", error.name);
      return send(res, 503, { error: "Database unavailable" });
    }
  };
}
