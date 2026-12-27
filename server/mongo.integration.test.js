import assert from "node:assert/strict";
import test from "node:test";
import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { MongoClient } from "mongodb";
import { createApi, hashPassword } from "./api.js";

// Deliberately opt-in and loopback-only: never run against the production database.
const uri = process.env.FABLE_TEST_MONGODB_URI;
test("MongoDB-backed session migration, expiry, login and revocation", { skip: !uri }, async () => {
  assert.match(uri, /^mongodb:\/\/127\.0\.0\.1:\d+\/?$/);
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  const databaseName = `fable_test_${randomUUID().replaceAll("-", "")}`;
  const db = client.db(databaseName);
  let server;
  try {
    await client.connect();
    const password = "synthetic-password-123";
    const user = await db.collection("users").insertOne({ email: "reader@example.test", passwordHash: await hashPassword(password), role: "user" });
    const legacy = "a".repeat(64);
    await db.collection("sessions").insertOne({ userId: user.insertedId, tokenHash: createHash("sha256").update(legacy).digest("hex") });
    const api = createApi({ MONGODB_URI: uri, MONGODB_DB: databaseName, VERCEL: true }, client);
    server = createServer(api);
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const base = `http://127.0.0.1:${server.address().port}`;
    const call = async (url, method = "GET", body, cookie, origin = base) => {
      const response = await fetch(base + url, { method, headers: { origin, "x-vercel-forwarded-for": "192.0.2.5", ...(cookie ? { cookie } : {}), ...(body !== undefined ? { "Content-Type": "application/json" } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
      return { status: response.status, headers: { "Set-Cookie": response.headers.get("set-cookie") }, body: await response.json() };
    };
    assert.equal((await call("/auth", "POST", { email: "reader@example.test", password }, undefined, "https://wrong-origin.example.test")).status, 403);
    assert.equal((await call("/me", "GET", undefined, `bingeo_session=${legacy}`)).status, 401);
    const ttl = (await db.collection("sessions").indexes()).find((index) => index.key.expiresAt === 1);
    assert.equal(ttl.expireAfterSeconds, 0);
    assert.ok((await db.collection("sessions").indexes()).some((index) => index.key.userId === 1));
    const catalogPlan = await db.collection("content").find({ published: true }).sort({ id: -1 }).hint({ published: 1, id: -1 }).explain("queryPlanner");
    assert.match(JSON.stringify(catalogPlan.queryPlanner.winningPlan), /published_1_id_-1/);
    assert.ok((await db.collection("uploads").indexes()).some((index) => index.key.status === 1 && index.key.createdAt === 1));
    for (const body of [null, [], 42, { email: { $ne: null }, password: "synthetic-password-123" }, { email: "reader@example.test", password: { $gt: "" } }]) {
      assert.equal((await call("/auth", "POST", body)).status, 400);
    }
    assert.equal((await call("/me", "GET", undefined, `bingeo_session=${"c".repeat(64)}`)).status, 401);
    const login = await call("/auth", "POST", { email: "reader@example.test", password });
    assert.equal(login.status, 200);
    const cookie = login.headers["Set-Cookie"].split(";")[0];
    assert.match(login.headers["Set-Cookie"], /; Secure$/);
    assert.equal((await call("/me", "GET", undefined, cookie)).status, 200);
    assert.equal((await call("/admin/users", "GET", undefined, cookie)).status, 403);
    // Exercise every admin method family at the actual HTTP perimeter, without storage access.
    const uploadId = "123e4567-e89b-42d3-a456-426614174000";
    const accountId = user.insertedId.toString();
    const adminRoutes = [
      ["GET", "/admin/content"], ["POST", "/admin/content"], ["PUT", "/admin/content/7"], ["DELETE", "/admin/content/7"],
      ["GET", "/admin/users"], ["POST", "/admin/users"], ["GET", `/admin/users/${accountId}`], ["PATCH", `/admin/users/${accountId}`], ["DELETE", `/admin/users/${accountId}`], ["PUT", `/admin/users/${accountId}/password`],
      ["GET", "/admin/uploads?contentId=7"], ["POST", "/admin/uploads"], ["POST", "/admin/uploads/cleanup"], ["PUT", `/admin/uploads/${uploadId}/parts/1/0`], ["DELETE", `/admin/uploads/${uploadId}`], ["POST", `/admin/uploads/${uploadId}/complete`],
    ];
    const userRoutes = [["GET", "/me"], ["PATCH", "/me"], ["PUT", "/me/password"], ["PUT", "/me/activity"], ["GET", "/catalog"], ["GET", "/downloads/7"], ["POST", "/watch-tickets"], ["POST", "/watch-tickets/Abc123456789012"], ["GET", `/media/posters/${uploadId}`], ["GET", `/streams/${"a".repeat(64)}/source`], ["GET", `/streams/${"a".repeat(64)}/index.m3u8`], ["GET", `/streams/${"a".repeat(64)}/v480/seg_00001.ts`]];
    for (const [method, path] of adminRoutes) {
      const body = method === "GET" ? undefined : {};
      assert.equal((await call(path, method, body)).status, 401, `${method} ${path}: unauthenticated`);
      assert.equal((await call(path, method, body, cookie)).status, 403, `${method} ${path}: regular user`);
    }
    for (const [method, path] of userRoutes) assert.equal((await call(path, method, method === "GET" ? undefined : {})).status, 401, `${method} ${path}: unauthenticated`);
    assert.equal((await call("/me/activity", "PUT", { ownerId: "different-account", myList: [], watchProgress: {}, watchHistory: {} }, cookie)).status, 403);
    assert.equal((await call("/me", "PATCH", { displayName: "Synthetic" }, cookie, "https://different-origin.example.test")).status, 403);
    const tokenHash = createHash("sha256").update(cookie.split("=")[1]).digest("hex");
    const session = await db.collection("sessions").findOne({ tokenHash });
    assert.equal(session.expiresAt.getTime() - session.createdAt.getTime(), 7 * 24 * 60 * 60 * 1000);
    assert.equal(login.body.sessionExpiresAt, session.expiresAt.getTime());
    assert.equal((await call("/me", "GET", undefined, cookie)).body.sessionExpiresAt, session.expiresAt.getTime());
    await db.collection("sessions").updateOne({ tokenHash }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    assert.equal((await call("/me", "GET", undefined, cookie)).status, 401);
    const nextLogin = await call("/auth", "POST", { email: "reader@example.test", password });
    const nextCookie = nextLogin.headers["Set-Cookie"].split(";")[0];
    const other = await call("/auth", "POST", { email: "reader@example.test", password });
    const otherCookie = other.headers["Set-Cookie"].split(";")[0];
    const currentSession = await db.collection("sessions").findOne({ tokenHash: createHash("sha256").update(nextCookie.split("=")[1]).digest("hex") });
    const stream = "a".repeat(64);
    await db.collection("streams").insertOne({ tokenHash: createHash("sha256").update(stream).digest("hex"), userId: user.insertedId, sessionId: currentSession._id, uploadId: "synthetic", contentId: 999, expiresAt: new Date(Date.now() + 60000) });
    const streamPath = `/streams/${stream}/index.m3u8`;
    assert.equal((await call(streamPath)).status, 401);
    assert.equal((await call(streamPath, "GET", undefined, otherCookie)).status, 403);
    assert.equal((await call(streamPath, "GET", undefined, nextCookie)).status, 404); // owner reaches content check but no real object exists

    // Short-lived watch tickets are bound to the issuing session and single-use.
    await db.collection("content").insertOne({ id: 7, type: "Movie", image: `/api/media/posters/${uploadId}`, videoSrc: `bingeo:video:${uploadId}`, published: true });
    await db.collection("uploads").insertOne({ _id: uploadId, contentId: 7, episode: null, kind: "video", status: "ready" });
    const ticket = await call("/watch-tickets", "POST", { id: 7 }, nextCookie);
    assert.equal(ticket.status, 201);
    const ticketPath = `/watch-tickets/${ticket.body.code}`;
    assert.equal((await call(ticketPath, "POST", {}, otherCookie)).status, 404);
    assert.equal((await call(ticketPath, "POST", {}, nextCookie)).status, 200);
    assert.equal((await call(ticketPath, "POST", {}, nextCookie)).status, 404);

    const newPassword = "synthetic-new-password-456";
    assert.equal((await call("/me/password", "PUT", { currentPassword: password, newPassword }, nextCookie)).status, 200);
    assert.equal((await call("/me", "GET", undefined, nextCookie)).status, 200);
    assert.equal((await call("/me", "GET", undefined, otherCookie)).status, 401);
    assert.equal((await call("/auth", "POST", { email: "reader@example.test", password })).status, 401);
    assert.equal((await call("/auth", "POST", { email: "reader@example.test", password: newPassword })).status, 200);
    assert.equal((await call("/logout", "POST", {}, nextCookie)).status, 200);
    assert.equal((await call("/me", "GET", undefined, nextCookie)).status, 401);
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    await db.dropDatabase().catch(() => {});
    await client.close();
  }
});
