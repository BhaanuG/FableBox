import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { masterPlaylist, renditionPlan, scalingFilter } from "./quality.js";
import { parseHlsQualities } from "../src/utils/hlsQuality.js";

test("future uploads use the existing rendition ladder, no extra copies", () => {
  assert.deepEqual(renditionPlan(400).map((p) => p.label), ["v480"]);
  assert.deepEqual(renditionPlan(1080).map((p) => p.label), ["v720", "v480"]);
  const playlist = masterPlaylist([{ label: "v720", width: 1280, height: 534, bandwidth: 3200000 }, { label: "v480", width: 854, height: 356, bandwidth: 1700000 }]);
  assert.deepEqual(parseHlsQualities(playlist).map((p) => p.height), [534, 356]);
  assert.throws(() => masterPlaylist([{ label: "../bad", width: 1, height: 1, bandwidth: 1 }]));
});

const installed = ["ffmpeg", "ffprobe"].every((c) => spawnSync(c, ["-version"], { stdio: "ignore" }).status === 0);
test("actual generated HLS segments report truthful dimensions without upscaling", { skip: !installed }, () => {
  const dir = mkdtempSync(join(tmpdir(), "fable-quality-"));
  try {
    const results = [];
    for (const p of renditionPlan(540)) {
      const segment = join(dir, `${p.label}.ts`);
      const run = spawnSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "color=black:s=960x540:r=24:d=1", "-vf", scalingFilter(p), "-c:v", "libx264", "-threads", "2", "-f", "mpegts", segment]);
      assert.equal(run.status, 0, run.stderr?.toString());
      const probe = spawnSync("ffprobe", ["-v", "error", "-protocol_whitelist", "file,pipe", "-format_whitelist", "mpegts", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "json", segment]);
      assert.equal(probe.status, 0, probe.stderr?.toString());
      results.push({ ...p, ...JSON.parse(probe.stdout).streams[0] });
    }
    assert.deepEqual(results.map(({ height }) => height), [540, 480]);
    assert.deepEqual(parseHlsQualities(masterPlaylist(results)).map((p) => p.height), [540, 480]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
