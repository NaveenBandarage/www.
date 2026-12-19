// All room assets are MPEG-2 Layer III at 24 kHz. Their Info frame carries
// the encoder delay and end padding as two packed 12-bit sample counts.
// Read this before decodeAudioData transfers the ArrayBuffer to the browser.
export function readPadding(bytes: ArrayBuffer) {
  const head = new TextDecoder("latin1").decode(bytes.slice(0, 512));
  const info = head.indexOf("Info");
  const tag = info + 120;
  if (info < 0 || head.length < tag + 24 || !head.startsWith("Lavc", tag))
    return null;
  const view = new DataView(bytes);
  // Full Info header (frame count, byte count, seek table, quality).
  if (view.getUint32(info + 4) !== 15) return null;
  const samples = view.getUint32(info + 8) * 576;
  const before = view.getUint16(tag + 21) >> 4;
  const after = view.getUint16(tag + 22) & 0xfff;
  if (before + after >= samples) return null;
  return { samples, before, after };
}

export function loopBounds(
  buffer: Pick<AudioBuffer, "length" | "sampleRate">,
  padding: ReturnType<typeof readPadding>,
) {
  // Chromium already strips the padding. Only trim a buffer when its length
  // exactly matches the encoded frames, so an intentional rest stays intact.
  const raw = padding && buffer.length === padding.samples;
  const start = raw ? padding.before : 0;
  const end = buffer.length - (raw ? padding.after : 0);
  return { start: start / buffer.sampleRate, end: end / buffer.sampleRate };
}
