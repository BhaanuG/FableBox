import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { exactMediaSize, mediaInputOptions } from "./mediaInput.js";
const installed = ["ffmpeg", "ffprobe"].every((command) => spawnSync(command, ["-version"], { stdio: "ignore" }).status === 0);
test("real FFmpeg accepts supported video containers but rejects indirect uploaded manifests", { skip: !installed }, () => {
  const directory = mkdtempSync(join(tmpdir(), "fable-media-input-"));
  try {
    for (const extension of ["mp4", "mkv"]) {
      const file = join(directory, `sample.${extension}`);
      const made = spawnSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "color=black:s=32x32:r=10:d=0.2", "-c:v", "mpeg4", file]);
      assert.equal(made.status, 0, made.stderr?.toString());
      const verified = spawnSync("ffprobe", ["-v", "error", ...mediaInputOptions(), "-show_entries", "stream=codec_type", "-of", "json", file]);
      assert.equal(verified.status, 0, verified.stderr?.toString());
      assert.equal(JSON.parse(verified.stdout).streams[0].codec_type, "video");
    }
    const manifest = join(directory, "source");
    writeFileSync(manifest, "ffconcat version 1.0\nfile sample.mp4\n");
    const baseline = spawnSync("ffprobe", ["-v", "error", "-protocol_whitelist", "file,pipe", "-show_entries", "stream=codec_type", "-of", "json", manifest]);
    assert.equal(baseline.status, 0, baseline.stderr?.toString());
    const blocked = spawnSync("ffprobe", ["-v", "error", ...mediaInputOptions(), "-show_entries", "stream=codec_type", "-of", "json", manifest]);
    assert.notEqual(blocked.status, 0);
    const blockedEncode = spawnSync("ffmpeg", ["-v", "error", ...mediaInputOptions(), "-i", manifest, "-f", "null", "-"]);
    assert.notEqual(blockedEncode.status, 0);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

test("actual worker input bytes must match the claimed size", async () => {
  const run = (expected, chunks) => pipeline(Readable.from(chunks.map((chunk) => Buffer.from(chunk))), exactMediaSize(expected), new Writable({ write(_, __, done) { done(); } }));
  await run(4, ["ab", "cd"]);
  await assert.rejects(run(3, ["ab", "cd"]), /exceeds/);
  await assert.rejects(run(5, ["ab", "cd"]), /before expected/);
});
