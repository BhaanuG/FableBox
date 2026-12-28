// Keep the existing two-rendition storage budget and never upscale source video.
export function renditionPlan(height) {
  const low = { label: "v480", width: 854, height: 480, maxrate: "1500k", bufsize: "3000k", bandwidth: 1700000 };
  const high = { label: "v720", width: 1280, height: 720, maxrate: "3000k", bufsize: "6000k", bandwidth: 3200000 };
  return height > 480 ? [high, low] : [low];
}

export function scalingFilter(profile) {
  return `scale=w='min(iw,${profile.width})':h='min(ih,${profile.height})':force_original_aspect_ratio=decrease:force_divisible_by=2`;
}

export function masterPlaylist(renditions) {
  if (!renditions.length) throw new Error("No playable renditions");
  return "#EXTM3U\n#EXT-X-VERSION:3\n" + renditions.map(({ label, width, height, bandwidth }) => {
    if (!["v720", "v480"].includes(label) || ![width, height, bandwidth].every((n) => Number.isSafeInteger(n) && n > 0))
      throw new Error("Invalid rendition metadata");
    return `#EXT-X-STREAM-INF:BANDWIDTH=${bandwidth},RESOLUTION=${width}x${height}\n${label}/index.m3u8\n`;
  }).join("");
}
