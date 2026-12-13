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
