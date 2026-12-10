import assert from "node:assert/strict";
import test from "node:test";
import { hashPassword, parseContent, verifyPassword } from "./api.js";

const title = { title: "Example", type: "Movie", meta: "2026 • 2h", description: "", genre: "",
  image: "https://example.com/poster.jpg", videoSrc: "", published: true, showOnHome: true };

test("published content requires a valid image URL", () => {
  assert.equal(parseContent({ ...title, image: "" }), null);
  assert.equal(parseContent({ ...title, image: "javascript:alert(1)" }), null);
  assert.equal(parseContent({ ...title, type: "Other" }), null);
  assert.equal(parseContent(title)?.title, "Example");
  assert.equal(parseContent({ ...title, image: "", published: false })?.published, false);
});

test("passwords use salted hashes and verify without storing plaintext", () => {
  const first = hashPassword("ExamplePassword123");
  const second = hashPassword("ExamplePassword123");
  assert.notEqual(first, second);
  assert.equal(first.includes("ExamplePassword123"), false);
  assert.equal(verifyPassword("ExamplePassword123", first), true);
  assert.equal(verifyPassword("WrongPassword123", first), false);
});
