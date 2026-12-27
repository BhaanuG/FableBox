import assert from "node:assert/strict";
import test from "node:test";
import { catalogContent, createApi, hashPassword, newWatchCode, ownsContentMedia, parseContent, readBody, verifyPassword } from "./api.js";
import { catalogReady, handleMedia, isMediaRef, isPosterPath, rewritePlaylist } from "./media.js";
import { chunkSize, uploadSliceSize } from "./storage.js";
import { mediaOverviewPath, mediaWatchPath } from "../src/utils/mediaRoutes.js";

test("player return paths use the explicit title overview URL", () => {
  assert.equal(mediaOverviewPath({ title: "Doctor Stranger", type: "Series", id: 12 }), "/Series/Over-View/12-Doctor-Stranger");
  assert.equal(mediaOverviewPath({ title: "Example Movie", type: "Movie", id: 7 }), "/Movie/Over-View/7-Example-Movie");
});

test("watch codes use 15 unique mixed-case alphanumeric characters", () => {
  const codes = Array.from({ length: 1000 }, newWatchCode);
  assert.equal(new Set(codes).size, codes.length);
  assert.ok(codes.every((code) => /^[A-Za-z0-9]{15}$/.test(code) && /[A-Z]/.test(code) && /[a-z]/.test(code) && /\d/.test(code)));
});

test("series watch paths include the selected season, episode, title and ticket", () => {
  assert.equal(mediaWatchPath({ title: "Doctor Stranger", type: "Series", episode: { season: 2, number: 4, title: "New Beginning" } }, "123456789012345"), "/Series/Play/Doctor-Stranger/S2-E4/New-Beginning/123456789012345");
  assert.equal(mediaWatchPath({ title: "Example Movie", type: "Movie" }, "123456789012345"), "/Movie/Play/Example-Movie/123456789012345");
});

const title = { title: "Example", type: "Movie", meta: "2026 • 2h", description: "", genre: "",
  image: "https://example.com/poster.jpg", portraitImage: "", videoSrc: "", published: true };

test("a title stays out of the catalog until artwork and video are uploaded", () => {
  assert.equal(parseContent({ ...title, image: "" })?.image, "");
  assert.equal(parseContent({ ...title, image: "javascript:alert(1)" }), null);
  assert.equal(parseContent({ ...title, image: "http://example.com/poster.jpg" }), null);
  assert.equal(parseContent({ ...title, type: "Other" }), null);
  assert.equal(parseContent({ ...title, published: "true" }), null);
  assert.equal(parseContent(title)?.title, "Example");
  assert.equal(parseContent({ ...title, portraitImage: "javascript:alert(1)" }), null);
  const id = "123e4567-e89b-42d3-a456-426614174000";
  assert.equal(catalogReady({ ...title, image: `/api/media/posters/${id}` }), false);
  assert.equal(catalogReady({ ...title, image: `/api/media/posters/${id}`, videoSrc: `bingeo:video:${id}` }), true);
});

test("private media references accept only fixed UUID paths", () => {
  const id = "123e4567-e89b-42d3-a456-426614174000";
  assert.equal(isMediaRef(`bingeo:video:${id}`), true);
  assert.equal(isPosterPath(`/api/media/posters/${id}`), true);
  assert.equal(isMediaRef("bingeo:video:../../secret"), false);
  assert.equal(isPosterPath("/api/media/posters/../secret"), false);
  assert.equal(parseContent({ ...title, image: `/api/media/posters/${id}`, videoSrc: `bingeo:video:${id}` })?.videoSrc, `bingeo:video:${id}`);
});

test("HLS variants stay behind the authenticated stream route", () => {
  const token = "a".repeat(64);
  assert.match(rewritePlaylist("#EXTM3U\nv720/index.m3u8", token, "index.m3u8"), /\/api\/streams\/a{64}\/v720\/index\.m3u8/);
  assert.match(rewritePlaylist("#EXTM3U\nseg_00000.ts", token, "v480/index.m3u8"), /\/api\/streams\/a{64}\/v480\/seg_00000\.ts/);
  assert.throws(() => rewritePlaylist("https://example.com/video.ts", token, "v480/index.m3u8"));
});

test("series episodes are validated and playback URLs stay out of the catalog", () => {
  const episode = { season: 1, number: 1, title: "Pilot", description: "First episode", image: "", videoSrc: "https://example.com/pilot.m3u8" };
  const series = { ...title, type: "Series", episodes: [episode] };
  const parsed = parseContent(series);
  assert.equal(parsed.episodes[0].title, "Pilot");
  assert.equal(catalogContent({ ...parsed, id: 1 }).episodes.length, 0);
  assert.equal(catalogContent({ ...parsed, episodes: [episode, { ...episode, number: 2, title: "Second", videoSrc: "" }], id: 1 }).episodeCount, 2);
  assert.equal(catalogContent({ ...parsed, id: 1 }).videoSrc, undefined);
  assert.equal(parseContent({ ...series, episodes: [episode, episode] }), null);
  assert.equal(parseContent({ ...series, episodes: [{ ...episode, videoSrc: "javascript:alert(1)" }] }), null);
  assert.equal(parseContent({ ...title, episodes: [episode] }), null);
  assert.equal(parseContent({ ...series, episodes: undefined, videoSrc: episode.videoSrc }).episodes[0].videoSrc, episode.videoSrc);
});

test("passwords use salted hashes and verify without storing plaintext", async () => {
  const first = await hashPassword("ExamplePassword123");
  const second = await hashPassword("ExamplePassword123");
  assert.notEqual(first, second);
  assert.equal(first.includes("ExamplePassword123"), false);
  assert.equal(await verifyPassword("ExamplePassword123", first), true);
  assert.equal(await verifyPassword("WrongPassword123", first), false);
});

test("malformed password hashes fail closed and password work is bounded", async () => {
  for (const hash of [null, "scrypt:00:00", "scrypt:" + "00".repeat(16) + ":zz", "scrypt:" + "00".repeat(16) + ":00:extra"]) {
    assert.equal(await verifyPassword("test password", hash), false);
  }
  const first = hashPassword("test password");
  const second = hashPassword("test password");
  await assert.rejects(hashPassword("test password"), { status: 503 });
  const hashes = await Promise.all([first, second]);
  assert.equal(await verifyPassword("test password", hashes[0]), true);
});

test("request bodies work in both Vercel and Node without bypassing the size limit", async () => {
  assert.deepEqual(await readBody({ body: { displayName: "User" } }), { displayName: "User" });
  assert.deepEqual(await readBody({ async *[Symbol.asyncIterator]() { yield '{"displayName":"User"}'; } }), { displayName: "User" });
  await assert.rejects(readBody({ body: { value: "x".repeat(65536) } }), { status: 413 });
  assert.equal((await readBody({ body: { value: "x".repeat(65536) } }, 1048576)).value.length, 65536);
});

test("malformed JSON root and forged cookie shapes fail closed", async () => {
  for (const body of ["null", "[]", "123", '"name"']) await assert.rejects(readBody({ body }), { status: 400 });
  const api = createApi({ MONGODB_URI: "mongodb://unused" }, { async connect() { throw new Error("Invalid cookies must not access MongoDB"); } });
  const token = "a".repeat(64);
  for (const cookie of ["bingeo_session=short", `bingeo_session=${token}; bingeo_session=${token}`, `bingeo_session=${token}=extra`]) {
    let status;
    await api({ url: "/catalog", method: "GET", headers: { cookie } }, { writeHead(code) { status = code; }, end() {} });
    assert.equal(status, 401);
  }
});

test("signed-out session check does not wait for MongoDB", async () => {
  const api = createApi({ MONGODB_URI: "mongodb://unused" }, { async connect() { throw new Error("MongoDB should not be contacted"); } });
  let status;
  await api({ url: "/me", method: "GET", headers: {} }, { writeHead(code) { status = code; }, end() {} });
  assert.equal(status, 401);
});

test("catalog and upload routes enforce server-side account roles", async () => {
  let account = null;
  const collections = {
    sessions: { async dropIndex() {}, async findOne() { return account ? { _id: "session", userId: "user" } : null; } },
    users: { async findOne() { return account; } },
    loginAttempts: { async findOneAndUpdate() { return { count: 1 }; } },
  };
  const client = { async connect() {}, db() { return { collection(name) { return {
    async createIndex() {}, ...(collections[name] || {}),
  }; } }; } };
  const api = createApi({ MONGODB_URI: "mongodb://unused" }, client);
  const call = async (url, method = "GET") => {
    let status;
    const response = { writeHead(code) { status = code; }, end() {} };
    await api({ url, method, headers: { host: "bingeo.test", origin: "https://bingeo.test", cookie: `bingeo_session=${"a".repeat(64)}` } }, response);
    return status;
  };
  assert.equal(await call("/catalog"), 401);
  account = { _id: { toString: () => "user" }, role: "user" };
  assert.equal(await call("/admin/uploads", "POST"), 403);
  assert.equal(await call("/admin/uploads/123e4567-e89b-42d3-a456-426614174000/parts/1/0", "PUT"), 403);
});

test("a published movie can issue and redeem a watch ticket", async () => {
  const mediaId = "123e4567-e89b-42d3-a456-426614174000";
  const movie = { id: 7, type: "Movie", image: `/api/media/posters/${mediaId}`, videoSrc: `bingeo:video:${mediaId}`, published: true };
  let ticket;
  let reservationAttempts = 0;
  const collections = {
    sessions: { dropIndex: async () => {}, findOne: async () => ({ _id: "session", userId: "user" }) },
    users: { findOne: async () => ({ _id: "user", role: "user" }) },
    loginAttempts: { findOneAndUpdate: async () => ({ count: 1 }) },
    content: { findOne: async (_, options) => Object.fromEntries(Object.keys(options.projection).map((key) => [key, movie[key]])) },
    watchTickets: { insertOne: async (value) => { ticket = value; }, findOneAndDelete: async () => ticket },
    watchCodeHistory: { insertOne: async () => { if (reservationAttempts++ === 0) throw { code: 11000 }; } },
    uploads: { findOne: async () => null },
  };
  const client = { connect: async () => {}, db: () => ({ collection: (name) => ({ createIndex: async () => {}, ...collections[name] }) }) };
  const api = createApi({ MONGODB_URI: "mongodb://unused" }, client);
  const call = async (url, body) => {
    let status;
    let data;
    await api({ url, method: "POST", body, headers: { host: "istrem.test", origin: "https://istrem.test", cookie: `bingeo_session=${"a".repeat(64)}` } }, {
      writeHead(code) { status = code; }, end(value) { data = JSON.parse(value); },
    });
    return { status, data };
  };
  const issued = await call("/watch-tickets", { id: movie.id });
  assert.equal(issued.status, 201);
  assert.match(issued.data.code, /^[A-Za-z0-9]{15}$/);
  assert.equal(reservationAttempts, 2);
  const redeemed = await call(`/watch-tickets/${issued.data.code}`);
  assert.equal(redeemed.data.error, "Media unavailable");
});

test("remote upload rejects wrong part sizes before contacting Blomp", async () => {
  assert.ok(uploadSliceSize < 4_500_000);
  assert.ok(chunkSize >= 5 * 1024 * 1024);
  const id = "123e4567-e89b-42d3-a456-426614174000";
  const upload = { _id: id, status: "uploading", kind: "video", size: chunkSize + 1 };
  const database = { collection: () => ({ findOne: async () => upload }) };
  let status;
  await handleMedia({ url: `/admin/uploads/${id}/parts/1/0`, headers: { "content-type": "application/octet-stream" }, body: Buffer.alloc(1) }, {}, {
    database, content: {}, path: `/admin/uploads/${id}/parts/1/0`, method: "PUT", send: (_, code) => { status = code; },
  });
  assert.equal(status, 400);
});

test("expired and legacy sessions cannot authorize an online account", async () => {
  let expiry;
  let lookup;
  let ttlIndex = false;
  const collections = {
    sessions: {
      createIndex: async (key, options) => { if (key.expiresAt === 1) ttlIndex = options.expireAfterSeconds === 0; },
      findOne: async (query) => {
        lookup = query;
        return expiry instanceof Date && expiry > query.expiresAt.$gt ? { _id: "session", userId: "user" } : null;
      },
    },
    users: { findOne: async () => ({ _id: "user", role: "user" }) },
  };
  const client = { connect: async () => {}, db: () => ({ collection: (name) => ({ createIndex: async () => {}, ...collections[name] }) }) };
  const api = createApi({ MONGODB_URI: "mongodb://unused" }, client);
  const me = async () => {
    let status;
    await api({ url: "/me", method: "GET", headers: { cookie: `bingeo_session=${"a".repeat(64)}` } }, {
      writeHead(code) { status = code; }, end() {},
    });
    return status;
  };
  assert.equal(await me(), 401);
  expiry = new Date(Date.now() - 1000);
  assert.equal(await me(), 401);
  expiry = new Date(Date.now() + 60000);
  assert.equal(await me(), 200);
  assert.ok(lookup.expiresAt.$gt instanceof Date);
  assert.equal(ttlIndex, true);
});

test("new sessions expire and account-level throttling applies across addresses", async () => {
  let inserted;
  let accountCount = 1;
  const account = { _id: "user", role: "user", email: "reader@example.test", passwordHash: await hashPassword("test password") };
  const collections = {
    sessions: { findOne: async () => null, insertOne: async (value) => { inserted = value; } },
    users: { findOne: async () => account },
    loginAttempts: {
      findOneAndUpdate: async ({ _id }) => ({ count: _id.startsWith("login-account:") ? accountCount : 1 }),
      deleteOne: async () => {},
    },
  };
  const client = { connect: async () => {}, db: () => ({ collection: (name) => ({ createIndex: async () => {}, ...collections[name] }) }) };
  const api = createApi({ MONGODB_URI: "mongodb://unused", VERCEL: true }, client);
  async function login() {
    let status;
    const headers = {};
    await api({
      url: "/auth", method: "POST", body: { email: account.email, password: "test password" },
      headers: { host: "fable.test", origin: "https://fable.test", "x-vercel-forwarded-for": "192.0.2.1" },
      socket: {},
    }, { setHeader(name, value) { headers[name] = value; }, writeHead(code) { status = code; }, end() {} });
    return { status, headers };
  }
  const accepted = await login();
  assert.equal(accepted.status, 200);
  assert.equal(inserted.expiresAt.getTime() - inserted.createdAt.getTime(), 7 * 24 * 60 * 60 * 1000);
  assert.match(accepted.headers["Set-Cookie"], /; Secure$/);
  accountCount = 41;
  inserted = null;
  const blocked = await login();
  assert.equal(blocked.status, 401);
  assert.equal(inserted, null);
});

// Simulate a login finishing after an administrator has changed the credential.
test("sessions created against a superseded credential version do not authorize requests", async () => {
  let sessionVersion = "previous";
  const collections = {
    sessions: { findOne: async () => ({ _id: "session", userId: "user", credentialVersion: sessionVersion }) },
    users: { findOne: async () => ({ _id: "user", role: "user", credentialVersion: "current" }) },
  };
  const client = { connect: async () => {}, db: () => ({ collection: (name) => ({ createIndex: async () => {}, ...collections[name] }) }) };
  const api = createApi({ MONGODB_URI: "mongodb://unused" }, client);
  const me = async () => {
    let status;
    await api({ url: "/me", method: "GET", headers: { cookie: `bingeo_session=${"a".repeat(64)}` } }, { writeHead(code) { status = code; }, end() {} });
    return status;
  };
  assert.equal(await me(), 401);
  sessionVersion = null;
  assert.equal(await me(), 401);
  sessionVersion = "current";
  assert.equal(await me(), 200);
});

test("private media references cannot be attached across titles or episodes", async () => {
  const media = "123e4567-e89b-42d3-a456-426614174000";
  const queries = [];
  const database = { collection: () => ({ findOne: async (query) => { queries.push(query); return query.contentId === 7 && query.episode?.season === 1 && query.episode?.number === 2 ? { _id: media } : null; } }) };
  const item = { episodes: [{ season: 1, number: 2, videoSrc: `bingeo:video:${media}` }] };
  assert.equal(await ownsContentMedia(database, item, null), false);
  assert.equal(await ownsContentMedia(database, item, 8), false);
  assert.equal(await ownsContentMedia(database, item, 7), true);
  assert.equal(await ownsContentMedia(database, { episodes: [{ ...item.episodes[0], number: 3 }] }, 7), false);
  assert.equal(queries[1].kind, "video");
});
