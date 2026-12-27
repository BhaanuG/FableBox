// User uploads are single MP4/MOV or Matroska media objects. Reject playlist,
// concat, image-sequence and other indirect demuxers that can open extra files.
export const mediaInputOptions = () => [
  "-protocol_whitelist", "file,pipe",
  "-format_whitelist", "mov,mp4,m4a,3gp,3g2,mj2,matroska,webm",
];
