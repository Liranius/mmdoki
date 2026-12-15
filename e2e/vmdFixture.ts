// Two linear keyframes for the generated two-link PMX. VMD 0002 uses
// 15-byte Shift_JIS bone names, little-endian frames and 64 curve bytes.
export function makeVmd(bone = 'footIK') {
  const bytes = Buffer.alloc(54 + 111 * 2 + 5 * 4);
  bytes.write('Vocaloid Motion Data 0002');
  bytes.write('Panels', 30);
  bytes.writeUInt32LE(2, 50);
  for (const index of [0, 1]) {
    const offset = 54 + index * 111;
    bytes.write(bone, offset, 15);
    bytes.writeUInt32LE(index * 120, offset + 15);
    bytes.writeFloatLE(index, offset + 19);
    bytes.writeFloatLE(index, offset + 23);
    bytes.writeFloatLE(1, offset + 43);
    for (let n = 0; n < 16; n++) bytes[offset + 47 + n] = n < 8 ? 20 : 107;
  }
  return bytes;
}

// Morph-only motion. At frame 0 the last material is half transparent,
// at 60 the model is hidden by VMD, at 120 only that material is invisible.
export function makeFadeVmd() {
  const bytes = Buffer.alloc(58 + 23 * 2 + 16 + 9 * 3);
  bytes.write('Vocaloid Motion Data 0002');
  bytes.write('Panels', 30);
  bytes.writeUInt32LE(2, 54);
  for (const index of [0, 1]) {
    const offset = 58 + index * 23;
    bytes.write('fade', offset);
    bytes.writeUInt32LE(index * 120, offset + 15);
    bytes.writeFloatLE(0.5 + index * 0.5, offset + 19);
  }
  bytes.writeUInt32LE(3, 116);
  for (const [index, frame] of [0, 60, 90].entries()) {
    const offset = 120 + index * 9;
    bytes.writeUInt32LE(frame, offset);
    bytes[offset + 4] = frame === 60 ? 0 : 1;
  }
  return bytes;
}
