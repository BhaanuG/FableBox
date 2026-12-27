import test from "node:test";
import assert from "node:assert/strict";
import { offlineSessionRecord, readOfflineSession } from "./offlineSession.js";
test("offline cache cannot elevate role or outlive the server session", () => {
  const now = 1000;
  const user = { id: "synthetic", role: "admin", offline: false };
  const saved = offlineSessionRecord(user, 2000, now);
  assert.equal(saved.role, "user");
  assert.equal(readOfflineSession(JSON.stringify({ ...saved, role: "admin", offline: false }), now).role, "user");
  assert.equal(readOfflineSession(JSON.stringify(saved), 2000), null);
  assert.equal(readOfflineSession(JSON.stringify(user), now), null);
  assert.equal(offlineSessionRecord(user, now, now), null);
});
