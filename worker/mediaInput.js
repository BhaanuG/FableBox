import { Transform } from "node:stream";

// User uploads are single MP4/MOV or Matroska media objects. Reject playlist,
// concat, image-sequence and other indirect demuxers that can open extra files.
export const mediaInputOptions = () => [
  "-protocol_whitelist", "file,pipe",
  "-format_whitelist", "mov,mp4,m4a,3gp,3g2,mj2,matroska,webm",
];

// Enforce actual streamed bytes rather than trusting only the object metadata.
export function exactMediaSize(expected) {
  if (!Number.isSafeInteger(expected) || expected < 1) throw new Error("Invalid media size");
  let total = 0;
  return new Transform({
    transform(chunk, _, callback) {
      total += chunk.length;
      if (total > expected) return callback(new Error("Source exceeds expected size"));
      callback(null, chunk);
    },
    flush(callback) { callback(total === expected ? undefined : new Error("Source ended before expected size")); },
  });
}
