export function parseHlsQualities(playlist) {
  const levels = [];
  let height = null;
  for (const line of playlist.split(/\r?\n/)) {
    if (line.startsWith("#EXT-X-STREAM-INF:")) height = Number(line.match(/RESOLUTION=\d+x(\d+)/)?.[1]) || null;
    else if (height && line && !line.startsWith("#")) {
      const level = levels.length;
      levels.push({ id: String(level), level, height, url: line });
      height = null;
    }
  }
  return levels.sort((a, b) => b.height - a.height);
}
