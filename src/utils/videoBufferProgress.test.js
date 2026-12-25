import assert from "node:assert/strict";
import test from "node:test";
import { formatLoadPercent, measuredLoadPercent } from "./videoBufferProgress.js";

test("formats only measurable loading progress without showing a false zero", () => {
  assert.equal(measuredLoadPercent(0, 100), null);
  assert.equal(measuredLoadPercent(1, 0), null);
  assert.equal(measuredLoadPercent(1, 1000), 0.1);
  assert.equal(formatLoadPercent(null), "Loading");
  assert.equal(formatLoadPercent(0.1), "<1%");
  assert.equal(formatLoadPercent(48.9), "48%");
  assert.equal(formatLoadPercent(120), "100%");
});
