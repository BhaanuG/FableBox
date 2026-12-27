import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { MongoClient, ObjectId } from "mongodb";
import { catalogReady, catalogPosterUrls, createStream, deleteMedia, handleMedia, isPosterPath, isMediaRef, isReleased, streamDownload } from "./media.js";
const cookieName = "bingeo_session";
const loginWindow = 15 * 60 * 1000;
const sessionLifetime = (role) => (role === "admin" ? 24 : 7 * 24) * 60 * 60 * 1000;
const watchCodeCharacters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
export const newWatchCode = () => {
  let code;
  do { code = Array.from({ length: 15 }, () => watchCodeCharacters[randomInt(watchCodeCharacters.length)]).join(""); }
  while (!/[A-Z]/.test(code) || !/[a-z]/.test(code) || !/\d/.test(code));
  return code;
};

const deriveKey = promisify(scrypt);
const maxActivePasswordJobs = 2;
let activePasswordJobs = 0;
const passwordKey = async (password, salt) => {
  if (activePasswordJobs >= maxActivePasswordJobs) {
    throw Object.assign(new Error("Authentication temporarily unavailable. Try again shortly."), { status: 503 });
  }
  activePasswordJobs++;
  try { return await deriveKey(password, salt, 64); }
  finally { activePasswordJobs--; }
};

export const hashPassword = async (password) => {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString("hex")}:${(await passwordKey(password, salt)).toString("hex")}`;
};
// Unknown accounts still pay the same fixed-cost key derivation without a valid credential.
const dummyPasswordHash = `scrypt:${randomBytes(16).toString("hex")}:${randomBytes(64).toString("hex")}`;

export const verifyPassword = async (password, stored) => {
  if (typeof password !== "string" || password.length > 128 || typeof stored !== "string" ||
      !/^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/i.test(stored)) return false;
  const [, salt, hash] = stored.split(":");
  const expected = Buffer.from(hash, "hex");
  const actual = await passwordKey(password, Buffer.from(salt, "hex"));
  return timingSafeEqual(expected, actual);
};

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'", "Permissions-Policy": "camera=(), microphone=(), geolocation=()" });
  res.end(JSON.stringify(body));
};

const parseJsonObject = (text) => {
  try {
    const value = JSON.parse(text || "{}");
    if (value === null || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected JSON object");
    return value;
  } catch { throw Object.assign(new Error("Invalid JSON object"), { status: 400 }); }
};

export const readBody = async (req, limit = 65536) => {
  if (req.body !== undefined) {
    const text = typeof req.body === "string" ? req.body : Buffer.isBuffer(req.body) ? req.body.toString("utf8") : JSON.stringify(req.body);
    if (Buffer.byteLength(text) > limit) throw Object.assign(new Error("Request too large"), { status: 413 });
    return parseJsonObject(text);
  }
  let text = "";
  for await (const chunk of req) {
    text += chunk;
    if (Buffer.byteLength(text) > limit) throw Object.assign(new Error("Request too large"), { status: 413 });
  }
  return parseJsonObject(text);
};

const publicUser = (user) => ({
  id: user._id.toString(), email: user.email, displayName: user.displayName || "", role: user.role || "user",
  signedInAt: user.createdAt?.getTime(),
  myList: user.myList || [], watchProgress: user.watchProgress || {}, watchHistory: user.watchHistory || {},
});

const validActivity = ({ myList, watchProgress, watchHistory }) => {
  if (!Array.isArray(myList) || myList.length > 100 || myList.some((id) => !Number.isSafeInteger(id) || id < 1)) return false;
  if (!watchProgress || typeof watchProgress !== "object" || Array.isArray(watchProgress)) return false;
  if (!watchHistory || typeof watchHistory !== "object" || Array.isArray(watchHistory)) return false;
  if (Object.keys(watchProgress).length > 1000 || Object.keys(watchHistory).length > 1000) return false;
  for (const [id, value] of Object.entries(watchProgress)) {
    if (!Number.isSafeInteger(Number(id)) || Number(id) < 1 || !value || typeof value !== "object" ||
      !Number.isFinite(value.percent) || value.percent < 0 || value.percent > 100) return false;
  }
  for (const [id, value] of Object.entries(watchHistory)) {
    if (!Number.isSafeInteger(Number(id)) || Number(id) < 1 || !value || typeof value !== "object" ||
      !Number.isFinite(value.lastWatchedAt) || value.lastWatchedAt < 0) return false;
  }
  return true;
};

const contentFields = ["title", "type", "meta", "description", "genre", "image", "portraitImage", "videoSrc", "episodes", "published", "launchAt"];
const validUrl = (value) => !value || (() => { try { return new URL(value).protocol === "https:"; } catch { return false; } })();
const validImage = (value) => isPosterPath(value) || validUrl(value);
const validVideo = (value) => isMediaRef(value) || validUrl(value);
const mediaReferences = (item) => new Set([item?.image, item?.portraitImage, item?.videoSrc, ...(item?.episodes || []).flatMap((episode) => [episode.image, episode.videoSrc])]
  .filter((value) => isPosterPath(value) || isMediaRef(value)));
export async function ownsContentMedia(database, item, contentId) {
  const checks = [];
  const poster = (ref) => { if (isPosterPath(ref)) checks.push({ _id: ref.slice(19), contentId, kind: { $in: ["poster", "portrait"] }, status: "ready" }); };
  const video = (ref, episode) => { if (isMediaRef(ref)) checks.push({ _id: ref.slice(13), contentId, kind: "video", episode, $or: [{ status: "ready" }, { status: "processing", sourceRetention: true }] }); };
  poster(item.image); poster(item.portraitImage); video(item.videoSrc, null);
  for (const episode of item.episodes || []) { poster(episode.image); video(episode.videoSrc, { season: episode.season, number: episode.number }); }
  if (!checks.length) return true;
  if (!Number.isSafeInteger(contentId) || contentId < 1) return false;
  const uploads = database.collection("uploads");
  for (const check of checks) if (!await uploads.findOne(check, { projection: { _id: 1 } })) return false;
  return true;
}
const seriesEpisodes = (item) => item.episodes || (item.type === "Series" && item.videoSrc ? [{ season: 1, number: 1, title: "Episode 1", description: "", image: "", videoSrc: item.videoSrc }] : []);
export const parseContent = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const item = Object.fromEntries(contentFields.map((key) => [key, body[key]]));
  item.portraitImage ??= "";
  item.launchAt ??= null;
  for (const key of ["title", "meta", "description", "genre", "image", "portraitImage", "videoSrc"]) {
    if (typeof item[key] !== "string") return null;
    item[key] = item[key].trim();
  }
  if (!item.title || item.title.length > 100 || !item.meta || item.meta.length > 60 ||
    item.description.length > 1000 || item.genre.length > 80 ||
    item.image.length > 2048 || item.portraitImage.length > 2048 || item.videoSrc.length > 2048 ||
    !validImage(item.image) || !validImage(item.portraitImage) || !validVideo(item.videoSrc) ||
    !["Movie", "Series"].includes(item.type) || typeof item.published !== "boolean" ||
    (item.launchAt !== null && (!Number.isSafeInteger(item.launchAt) || item.launchAt < 0 || item.launchAt > 8_640_000_000_000_000))) return null;
  if (item.type === "Movie") {
    if (item.episodes && (!Array.isArray(item.episodes) || item.episodes.length)) return null;
    item.episodes = [];
  } else {
    if (item.episodes === undefined) item.episodes = seriesEpisodes(item);
    if (!Array.isArray(item.episodes) || item.episodes.length > 200) return null;
    const positions = new Set();
    item.episodes = item.episodes.map((episode) => {
      if (!episode || typeof episode !== "object" || Array.isArray(episode)) return null;
      const { season, number } = episode;
      const title = typeof episode.title === "string" ? episode.title.trim() : "";
      const description = typeof episode.description === "string" ? episode.description.trim() : "";
      const image = typeof episode.image === "string" ? episode.image.trim() : "";
      const videoSrc = typeof episode.videoSrc === "string" ? episode.videoSrc.trim() : "";
      const position = `${season}:${number}`;
      if (!Number.isInteger(season) || season < 1 || season > 99 || !Number.isInteger(number) || number < 1 || number > 999 ||
        !title || title.length > 100 || description.length > 1000 || image.length > 2048 || videoSrc.length > 2048 ||
        !validImage(image) || !validVideo(videoSrc) || positions.has(position)) return null;
      positions.add(position);
      return { season, number, title, description, image, videoSrc };
    });
    if (item.episodes.includes(null)) return null;
    item.videoSrc = "";
  }
  return item;
};
const publicContent = (item) => ({ id: item.id, title: item.title, type: item.type, meta: item.meta,
  description: item.description, genre: item.genre, image: item.image, portraitImage: item.portraitImage || "", videoSrc: item.videoSrc,
  episodes: seriesEpisodes(item), published: item.published, launchAt: item.launchAt ?? null,
});
export const catalogContent = (item) => {
  const { videoSrc, ...details } = publicContent(item);
  details.episodeCount = details.episodes.length;
  details.episodes = details.episodes.filter((episode) => isMediaRef(episode.videoSrc)).map(({ videoSrc: episodeSource, ...episode }) => episode);
  return details;
};

export function createApi({ MONGODB_URI, MONGODB_DB = "bingeo", VERCEL }, suppliedClient) {
  if (!MONGODB_URI) throw new Error("MONGODB_URI is required for the API");
  const client = suppliedClient || new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 5000, maxPoolSize: 10, minPoolSize: 0, maxIdleTimeMS: 60000, waitQueueTimeoutMS: 5000 });
  let databasePromise;
  const db = () => {
    if (!databasePromise) databasePromise = (async () => {
      await client.connect();
      const database = client.db(MONGODB_DB);
      await Promise.all([
        database.collection("users").createIndex({ email: 1 }, { unique: true }),
        database.collection("sessions").createIndex({ tokenHash: 1 }, { unique: true }),
        database.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
        database.collection("sessions").createIndex({ userId: 1 }),
        database.collection("loginAttempts").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
        database.collection("content").createIndex({ id: 1 }, { unique: true }),
        database.collection("content").createIndex({ published: 1, id: -1 }),
        database.collection("watchTickets").createIndex({ codeHash: 1 }, { unique: true }),
        database.collection("watchTickets").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
        database.collection("streams").createIndex({ tokenHash: 1 }, { unique: true }),
        database.collection("streams").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
        database.collection("uploads").createIndex({ contentId: 1, createdAt: -1 }),
        database.collection("uploads").createIndex({ contentId: 1, kind: 1, status: 1, fingerprint: 1 }),
        database.collection("uploads").createIndex({ status: 1, leaseUntil: 1 }),
        database.collection("uploads").createIndex({ status: 1, createdAt: 1 }),
        database.collection("uploads").createIndex({ kind: 1, status: 1, createdAt: 1 }),
      ]);
      return database;
    })().catch((error) => { databasePromise = null; throw error; });
    return databasePromise;
  };
  const recordAttempt = async (database, key, limit = 10, windowMs = loginWindow) => {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + windowMs);
    const attempt = await database.collection("loginAttempts").findOneAndUpdate({ _id: key }, [
      { $set: {
        count: { $cond: [{ $gt: ["$expiresAt", now] }, { $add: [{ $ifNull: ["$count", 0] }, 1] }, 1] },
        expiresAt: { $cond: [{ $gt: ["$expiresAt", now] }, "$expiresAt", expiresAt] },
      } },
    ], { upsert: true, returnDocument: "after" });
    return attempt.count <= limit;
  };

  return async (req, res, next) => {
    try {
      const path = new URL(req.url, "http://localhost").pathname;
      const method = req.method;
      if (path === "/app-icon.svg" && method === "GET") {
        res.writeHead(200, { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'", "Referrer-Policy": "no-referrer" });
        res.end('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#141414"/><path fill="#c84d46" d="M115 373 170 85h72l-55 288zm115 0 55-288h72l-55 288zm115 0 55-288h72l-55 288z"/></svg>');
        return;
      }
      if (!["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method)) return send(res, 405, { error: "Method not allowed" });
      if (method !== "GET") {
        const origin = req.headers.origin;
        const host = req.headers.host;
        let validOrigin = false;
        try { validOrigin = Boolean(origin && host && new URL(origin).host === host); } catch {}
        if (!validOrigin) return send(res, 403, { error: "Invalid origin" });
        if (req.headers["sec-fetch-site"] === "cross-site") return send(res, 403, { error: "Invalid origin" });
      }
      const sessionCookies = typeof req.headers.cookie === "string" ? req.headers.cookie.split(";").map((part) => part.trim()).filter((part) => part.startsWith(`${cookieName}=`)).map((part) => part.slice(cookieName.length + 1)) : [];
      const token = sessionCookies.length === 1 && /^[0-9a-f]{64}$/.test(sessionCookies[0]) ? sessionCookies[0] : null;
      if (!token && path !== "/auth" && path !== "/logout") return send(res, 401, { error: "Sign in required" });
      const database = await db();
      const users = database.collection("users");
      const sessions = database.collection("sessions");
      const content = database.collection("content");
      const session = token && await sessions.findOne({
        tokenHash: createHash("sha256").update(token).digest("hex"),
        expiresAt: { $gt: new Date() },
      });
      const accountForSession = session && await users.findOne({ _id: session.userId });
      // An in-flight sign-in using a superseded password must not resurrect access.
      const user = accountForSession && (session.credentialVersion ?? null) === (accountForSession.credentialVersion ?? null) ? accountForSession : null;

      if (path === "/auth" && method === "POST") {
        const body = await readBody(req);
        const email = String(body.email || "").trim().toLowerCase();
        const password = body.password;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
          typeof password !== "string" || password.length < 8 || password.length > 128) return send(res, 400, { error: "Enter a valid email and a password of at least 8 characters." });
        // Vercel overwrites this header with the client IP; local Node uses the socket address.
        const address = VERCEL ? req.headers["x-vercel-forwarded-for"] || req.headers["x-forwarded-for"] : req.socket.remoteAddress;
        if (typeof address !== "string" || !address || address.length > 128) return send(res, 503, { error: "Sign in unavailable" });
        const attemptKey = `login:${createHash("sha256").update(address).digest("hex")}`;
        if (!await recordAttempt(database, attemptKey, 30)) return send(res, 429, { error: "Try again later." });
        const account = await users.findOne({ email });
        // Bound attempts across addresses without accumulating a new database key for every unknown email.
        const accountAttemptKey = account && `login-account:${account._id}`;
        const accountAllowed = !accountAttemptKey || await recordAttempt(database, accountAttemptKey, 40);
        if (!accountAllowed || !await verifyPassword(password, account?.passwordHash || dummyPasswordHash) || !account) {
          return send(res, 401, { error: "Invalid email or password." });
        }
        const newToken = randomBytes(32).toString("hex");
        const createdAt = new Date();
        const expiresAt = new Date(createdAt.getTime() + sessionLifetime(account.role));
        await sessions.insertOne({ userId: account._id, tokenHash: createHash("sha256").update(newToken).digest("hex"), createdAt,
          expiresAt, credentialVersion: account.credentialVersion ?? null });
        if (accountAttemptKey) await database.collection("loginAttempts").deleteOne({ _id: accountAttemptKey });
        const secure = Boolean(VERCEL) || req.socket.encrypted || req.headers["x-forwarded-proto"] === "https";
        res.setHeader("Set-Cookie", `${cookieName}=${newToken}; HttpOnly; SameSite=Strict; Path=/${secure ? "; Secure" : ""}`);
        return send(res, 200, { user: publicUser(account), sessionExpiresAt: expiresAt.getTime() });
      }
      if (path === "/me" && method === "GET") return user ? send(res, 200, { user: publicUser(user), sessionExpiresAt: session.expiresAt?.getTime() }) : send(res, 401, { error: "Sign in required" });
      if (path === "/logout" && method === "POST") {
        if (session) await sessions.deleteOne({ _id: session._id });
        res.setHeader("Set-Cookie", `${cookieName}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);
        return send(res, 200, { ok: true });
      }
      if (!user) return send(res, 401, { error: "Sign in required" });
      if (path === "/catalog" && method === "GET") {
        const titles = (await content.find({ published: true }, { projection: { id: 1, title: 1, type: 1, meta: 1, description: 1, genre: 1, image: 1, portraitImage: 1, videoSrc: 1, episodes: 1, published: 1, launchAt: 1 } }).sort({ id: -1 }).toArray()).filter((item) => isReleased(item) && catalogReady(item));
        const posterUrls = await catalogPosterUrls(database, titles);
        return send(res, 200, { titles: titles.map((item) => ({ ...catalogContent(item), posterUrl: posterUrls.get(`${item.id}:${item.image.slice(19)}`) || "",
          portraitPosterUrl: isPosterPath(item.portraitImage) ? posterUrls.get(`${item.id}:${item.portraitImage.slice(19)}`) || "" : "" })),
          posterExpiresAt: Date.now() + 10 * 60 * 1000 });
      }
      const downloadMatch = path.match(/^\/downloads\/(\d+)$/);
      if (downloadMatch && method === "GET") {
        const id = Number(downloadMatch[1]);
        const query = new URL(req.url, "http://localhost").searchParams;
        const season = query.has("season") ? Number(query.get("season")) : null;
        const number = query.has("episode") ? Number(query.get("episode")) : null;
        const item = await content.findOne({ id, published: true }, { projection: { type: 1, image: 1, videoSrc: 1, episodes: 1, published: 1, launchAt: 1 } });
        if (!isReleased(item) || !catalogReady(item)) return send(res, 404, { error: "Title not found" });
        let episode = null;
        let source = item.videoSrc;
        if (item.type === "Series") {
          if (!Number.isSafeInteger(season) || !Number.isSafeInteger(number)) return send(res, 400, { error: "Choose a series episode" });
          episode = item.episodes?.find((entry) => entry.season === season && entry.number === number);
          source = episode?.videoSrc;
        } else if (season !== null || number !== null) return send(res, 400, { error: "Invalid movie episode" });
        if (!isMediaRef(source)) return send(res, 404, { error: "Video unavailable" });
        const upload = await database.collection("uploads").findOne({ _id: source.slice(13), contentId: id, kind: "video", episode: episode ? { season, number } : null,
          $or: [{ status: "ready" }, { status: "processing", sourceRetention: true }] });
        if (!upload) return send(res, 404, { error: "Video unavailable" });
        const range = req.headers.range?.match(/^bytes=(\d+)-(\d+)$/);
        const start = range ? Number(range[1]) : -1;
        const end = range ? Number(range[2]) : -1;
        if (!range || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end < start || end >= upload.size || end - start >= 8 * 1024 * 1024) {
          res.writeHead(416, { "Content-Range": `bytes */${upload.size}`, "Cache-Control": "no-store" });
          return res.end();
        }
        return streamDownload(res, upload, start, end);
      }
      if (path === "/watch-tickets" && method === "POST") {
        const body = await readBody(req);
        const id = body?.id;
        if (!Number.isSafeInteger(id) || id < 1) return send(res, 400, { error: "Invalid title" });
        if (!await recordAttempt(database, `watch-ticket:${user._id}`, 10, 60_000)) return send(res, 429, { error: "Try again in a minute." });
        const item = await content.findOne({ id }, { projection: { type: 1, image: 1, videoSrc: 1, episodes: 1, published: 1, launchAt: 1 } });
        if (!isReleased(item) || !catalogReady(item)) return send(res, 404, { error: "Title not found" });
        let episode = null;
        if (item.type === "Series") {
          const episodes = seriesEpisodes(item).filter((entry) => isMediaRef(entry.videoSrc));
          const season = body.episode?.season ?? episodes[0]?.season;
          const number = body.episode?.number ?? episodes[0]?.number;
          if (!Number.isSafeInteger(season) || !Number.isSafeInteger(number)) return send(res, 400, { error: "Invalid episode" });
          episode = episodes.find((entry) => entry.season === season && entry.number === number);
          if (!episode) return send(res, 404, { error: "Episode not found" });
        } else if (body.episode !== undefined) return send(res, 400, { error: "Invalid episode" });
        const stream = await createStream(database, user, session, episode?.videoSrc || item.videoSrc, id, episode ? { season: episode.season, number: episode.number } : null);
        let code;
        let codeHash;
        for (let attempt = 0; attempt < 5; attempt++) {
          code = newWatchCode();
          codeHash = createHash("sha256").update(code).digest("hex");
          try {
            await database.collection("watchCodeHistory").insertOne({ _id: codeHash, createdAt: new Date() });
            break;
          } catch (error) {
            if (error?.code !== 11000 || attempt === 4) throw error;
          }
        }
        await database.collection("watchTickets").insertOne({
          codeHash, userId: user._id, sessionId: session._id,
          id, episode: episode ? { season: episode.season, number: episode.number } : null,
          expiresAt: new Date(Date.now() + 60000),
        });
        return send(res, 201, { code, id, videoSrc: stream?.videoSrc, episode: episode ? { season: episode.season, number: episode.number, title: episode.title } : null });
      }
      if (path.startsWith("/watch-tickets/") && method === "POST") {
        const code = path.slice("/watch-tickets/".length);
        if (!/^[A-Za-z0-9]{15}$/.test(code) || !/[A-Z]/.test(code) || !/[a-z]/.test(code) || !/\d/.test(code)) return send(res, 404, { error: "Watch link unavailable" });
        if (!await recordAttempt(database, `watch-redemption:${user._id}`, 30, 60_000)) return send(res, 429, { error: "Try again in a minute." });
        const ticket = await database.collection("watchTickets").findOneAndDelete({
          codeHash: createHash("sha256").update(code).digest("hex"), userId: user._id, sessionId: session._id,
          expiresAt: { $gt: new Date() },
        });
        if (!ticket) return send(res, 404, { error: "Watch link expired or already used" });
        const item = await content.findOne({ id: ticket.id }, { projection: { type: 1, image: 1, videoSrc: 1, episodes: 1, published: 1, launchAt: 1 } });
        if (!isReleased(item) || !catalogReady(item)) return send(res, 404, { error: "Title not found" });
        if (ticket.episode) {
          const episode = seriesEpisodes(item).find((entry) => entry.season === ticket.episode.season && entry.number === ticket.episode.number);
          if (!episode) return send(res, 404, { error: "Episode not found" });
          const stream = await createStream(database, user, session, episode.videoSrc, ticket.id, ticket.episode);
          return stream ? send(res, 200, { id: ticket.id, ...stream, episode: { season: episode.season, number: episode.number, title: episode.title } }) : send(res, 404, { error: "Media unavailable" });
        }
        const stream = await createStream(database, user, session, item.videoSrc, ticket.id, null);
        return stream ? send(res, 200, { id: ticket.id, ...stream }) : send(res, 404, { error: "Media unavailable" });
      }
      if (path.startsWith("/admin/") && user.role !== "admin") return send(res, 403, { error: "Admin access required" });
      if (await handleMedia(req, res, { database, user, session, content, path, method, send, readBody }) !== false) return;
      if (path === "/admin/content" && method === "GET") {
        return send(res, 200, { titles: (await content.find({}).sort({ id: 1 }).toArray()).map(publicContent) });
      }
      if (path === "/admin/content" && method === "POST") {
        const item = parseContent(await readBody(req, 1048576));
        if (!item) return send(res, 400, { error: "Enter valid title details and HTTPS image or video URLs." });
        if (!await ownsContentMedia(database, item, null)) return send(res, 400, { error: "Upload media after creating this title." });
        await database.collection("counters").updateOne({ _id: "content" }, { $max: { value: 1000000 } }, { upsert: true });
        const counter = await database.collection("counters").findOneAndUpdate({ _id: "content" }, { $inc: { value: 1 } }, { returnDocument: "after" });
        const record = { ...item, id: counter.value, createdAt: new Date(), updatedAt: new Date() };
        await content.insertOne(record);
        return send(res, 201, { title: publicContent(record) });
      }
      if (path.startsWith("/admin/content/")) {
        const id = Number(path.slice("/admin/content/".length));
        if (!Number.isSafeInteger(id) || id < 1) return send(res, 400, { error: "Invalid title" });
        if (method === "PUT") {
          const item = parseContent(await readBody(req, 1048576));
          if (!item) return send(res, 400, { error: "Enter valid title details and HTTPS image or video URLs." });
          const previous = await content.findOne({ id });
          if (!previous) return send(res, 404, { error: "Title not found" });
          if (!await ownsContentMedia(database, item, id)) return send(res, 400, { error: "Media does not belong to this title or episode." });
          const result = await content.findOneAndUpdate({ id }, { $set: { ...item, updatedAt: new Date() } }, { returnDocument: "after" });
          if (!result) return send(res, 404, { error: "Title not found" });
          const retained = mediaReferences(result);
          const removed = [...mediaReferences(previous)].filter((reference) => !retained.has(reference));
          await deleteMedia(database, removed, id, undefined, true);
          return send(res, 200, { title: publicContent(result) });
        }
        if (method === "DELETE") {
          const previous = await content.findOne({ id });
          const result = await content.deleteOne({ id });
          if (!result.deletedCount) return send(res, 404, { error: "Title not found" });
          await deleteMedia(database, mediaReferences(previous), id);
          return send(res, 200, { ok: true });
        }
      }
      if (path === "/me" && method === "PATCH") {
        const body = await readBody(req);
        const displayName = String(body.displayName || "").trim().replace(/\s+/g, " ");
        if (!displayName || displayName.length > 40) return send(res, 400, { error: "Enter a name under 40 characters." });
        await users.updateOne({ _id: user._id }, { $set: { displayName, updatedAt: new Date() } });
        return send(res, 200, { user: publicUser({ ...user, displayName }) });
      }
      if (path === "/me/password" && method === "PUT") {
        const body = await readBody(req);
        if (typeof body?.currentPassword !== "string" || body.currentPassword.length > 128 || typeof body?.newPassword !== "string" ||
          body.newPassword.length < 8 || body.newPassword.length > 128)
          return send(res, 400, { error: "Enter your current password and a new password of 8 to 128 characters." });
        const attemptKey = `password:${session._id}`;
        if (!await recordAttempt(database, attemptKey)) return send(res, 429, { error: "Try again later." });
        if (!await verifyPassword(body.currentPassword, user.passwordHash))
          return send(res, 401, { error: "Current password is incorrect." });
        if (body.currentPassword === body.newPassword)
          return send(res, 400, { error: "Choose a different new password." });
        const credentialVersion = randomBytes(16).toString("hex");
        const changed = await users.updateOne({ _id: user._id, passwordHash: user.passwordHash }, { $set: { passwordHash: await hashPassword(body.newPassword), credentialVersion, updatedAt: new Date() } });
        if (!changed.matchedCount) return send(res, 409, { error: "Password changed. Sign in again." });
        await sessions.updateOne({ _id: session._id, userId: user._id }, { $set: { credentialVersion } });
        await sessions.deleteMany({ userId: user._id, _id: { $ne: session._id } });
        await database.collection("loginAttempts").deleteOne({ _id: attemptKey });
        return send(res, 200, { ok: true });
      }
      if (path === "/me/activity" && method === "PUT") {
        const body = await readBody(req, 256 * 1024);
        if (body.ownerId !== user._id.toString()) return send(res, 403, { error: "Wrong account" });
        if (!validActivity(body)) return send(res, 400, { error: "Invalid activity" });
        await users.updateOne({ _id: user._id }, { $set: { myList: body.myList, watchProgress: body.watchProgress, watchHistory: body.watchHistory, updatedAt: new Date() } });
        return send(res, 200, { ok: true });
      }
      if (path === "/admin/users" && method === "GET" && user.role === "admin") {
        const list = await users.find({}, { projection: { passwordHash: 0 } }).sort({ createdAt: -1 }).limit(500).toArray();
        return send(res, 200, { users: list.map(publicUser) });
      }
      if (path === "/admin/users" && method === "POST") {
        const body = await readBody(req);
        const email = String(body.email || "").trim().toLowerCase();
        const displayName = String(body.displayName || "").trim();
        const password = body.password;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
          !displayName || displayName.length > 40 || typeof password !== "string" || password.length < 8 || password.length > 128)
          return send(res, 400, { error: "Enter a valid email, name, and password of at least 8 characters." });
        const now = new Date();
        const account = { email, displayName, role: "user", passwordHash: await hashPassword(password),
          myList: [], watchProgress: {}, watchHistory: {}, createdAt: now, updatedAt: now };
        try { const result = await users.insertOne(account); return send(res, 201, { user: publicUser({ ...account, _id: result.insertedId }) }); }
        catch (error) { if (error.code === 11000) return send(res, 409, { error: "Account already exists." }); throw error; }
      }
      if (path.startsWith("/admin/users/") && user.role === "admin") {
        const [id, action, extra] = path.slice("/admin/users/".length).split("/");
        if (extra || (action && action !== "password")) return send(res, 404, { error: "Not found" });
        if (!ObjectId.isValid(id)) return send(res, 400, { error: "Invalid user" });
        const account = await users.findOne({ _id: new ObjectId(id) });
        if (!account) return send(res, 404, { error: "User not found" });
        if (action === "password") {
          if (method !== "PUT") return send(res, 405, { error: "Method not allowed" });
          if (account._id.equals(user._id)) return send(res, 400, { error: "Change your own password from Profile." });
          const body = await readBody(req);
          if (typeof body?.password !== "string" || body.password.length < 8 || body.password.length > 128)
            return send(res, 400, { error: "Enter a new password of 8 to 128 characters." });
          const attemptKey = `admin-password:${session._id}:${account._id}`;
          if (!await recordAttempt(database, attemptKey, 5)) return send(res, 429, { error: "Try again later." });
          await users.updateOne({ _id: account._id }, { $set: { passwordHash: await hashPassword(body.password), credentialVersion: randomBytes(16).toString("hex"), updatedAt: new Date() } });
          await sessions.deleteMany({ userId: account._id });
          await database.collection("loginAttempts").deleteOne({ _id: attemptKey });
          return send(res, 200, { ok: true });
        }
        if (method === "GET") return send(res, 200, { user: publicUser(account) });
        if (method === "PATCH") {
          const body = await readBody(req);
          const displayName = String(body.displayName || "").trim().replace(/\s+/g, " ");
          if (!displayName || displayName.length > 40) return send(res, 400, { error: "Enter a name under 40 characters." });
          await users.updateOne({ _id: account._id }, { $set: { displayName, updatedAt: new Date() } });
          return send(res, 200, { user: publicUser({ ...account, displayName }) });
        }
        if (method === "DELETE") {
          if (account._id.equals(user._id)) return send(res, 400, { error: "You cannot delete your own admin account." });
          await users.deleteOne({ _id: account._id });
          await sessions.deleteMany({ userId: account._id });
          return send(res, 200, { ok: true });
        }
      }
      return send(res, 404, { error: "Not found" });
    } catch (error) {
      if (error.status) return send(res, error.status, { error: error.message });
      const serverError = [...(error.reason?.servers?.values() || [])].find((server) => server.error)?.error;
      console.error("API error", error.name, error.code || serverError?.code || serverError?.cause?.code || "unknown");
      return send(res, 503, { error: "Database unavailable" });
    }
  };
}
