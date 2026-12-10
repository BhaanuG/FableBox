import assert from "node:assert/strict";
import test from "node:test";
import { catalogContent, hashPassword, newWatchCode, parseContent, readBody, verifyPassword } from "./api.js";

test("watch codes use 12 alphanumeric characters and differ across requests", () => {
  const codes = Array.from({ length: 1000 }, newWatchCode);
  assert.equal(new Set(codes).size, codes.length);
  assert.ok(codes.every((code) => /^[A-Za-z0-9]{12}$/.test(code)));
});

const title = { title: "Example", type: "Movie", meta: "2026 • 2h", description: "", genre: "",
  image: "https://example.com/poster.jpg", videoSrc: "", published: true, showOnHome: true };

test("published content requires a valid image URL", () => {
  assert.equal(parseContent({ ...title, image: "" }), null);
  assert.equal(parseContent({ ...title, image: "javascript:alert(1)" }), null);
  assert.equal(parseContent({ ...title, image: "http://example.com/poster.jpg" }), null);
  assert.equal(parseContent({ ...title, type: "Other" }), null);
  assert.equal(parseContent(title)?.title, "Example");
  assert.equal(parseContent({ ...title, image: "", published: false })?.published, false);
});

test("series episodes are validated and playback URLs stay out of the catalog", () => {
  const episode = { season: 1, number: 1, title: "Pilot", description: "First episode", image: "", videoSrc: "https://example.com/pilot.m3u8" };
  const series = { ...title, type: "Series", episodes: [episode] };
  const parsed = parseContent(series);
  assert.equal(parsed.episodes[0].title, "Pilot");
  assert.equal(catalogContent({ ...parsed, id: 1 }).episodes[0].videoSrc, undefined);
  assert.equal(catalogContent({ ...parsed, id: 1 }).videoSrc, undefined);
  assert.equal(parseContent({ ...series, episodes: [episode, episode] }), null);
  assert.equal(parseContent({ ...series, episodes: [{ ...episode, videoSrc: "javascript:alert(1)" }] }), null);
  assert.equal(parseContent({ ...title, episodes: [episode] }), null);
  assert.equal(parseContent({ ...series, episodes: undefined, videoSrc: episode.videoSrc }).episodes[0].videoSrc, episode.videoSrc);
});

test("passwords use salted hashes and verify without storing plaintext", () => {
  const first = hashPassword("ExamplePassword123");
  const second = hashPassword("ExamplePassword123");
  assert.notEqual(first, second);
  assert.equal(first.includes("ExamplePassword123"), false);
  assert.equal(verifyPassword("ExamplePassword123", first), true);
  assert.equal(verifyPassword("WrongPassword123", first), false);
});

test("request bodies work in both Vercel and Node without bypassing the size limit", async () => {
  assert.deepEqual(await readBody({ body: { displayName: "User" } }), { displayName: "User" });
  assert.deepEqual(await readBody({ async *[Symbol.asyncIterator]() { yield '{"displayName":"User"}'; } }), { displayName: "User" });
  await assert.rejects(readBody({ body: { value: "x".repeat(65536) } }), { status: 413 });
  assert.equal((await readBody({ body: { value: "x".repeat(65536) } }, 1048576)).value.length, 65536);
});
