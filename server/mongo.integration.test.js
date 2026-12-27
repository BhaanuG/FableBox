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
    const legacy = "synthetic-legacy-token";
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
    const login = await call("/auth", "POST", { email: "reader@example.test", password });
    assert.equal(login.status, 200);
    const cookie = login.headers["Set-Cookie"].split(";")[0];
    assert.match(login.headers["Set-Cookie"], /; Secure$/);
    assert.equal((await call("/me", "GET", undefined, cookie)).status, 200);
    assert.equal((await call("/admin/users", "GET", undefined, cookie)).status, 403);
    const tokenHash = createHash("sha256").update(cookie.split("=")[1]).digest("hex");
    const session = await db.collection("sessions").findOne({ tokenHash });
    assert.equal(session.expiresAt.getTime() - session.createdAt.getTime(), 7 * 24 * 60 * 60 * 1000);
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
