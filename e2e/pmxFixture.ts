// A PMX 2.0 scene built in memory: a textured panel and a red panel bound
// to a dynamic sphere. Each panel uses one BDEF1 bone and its own material.
export function makePmx(
  texturePath: string,
  physics = true,
  chain = false,
  materials: readonly [string, ...string[]] = ['panel0', 'panel1'],
) {
  const bytes: number[] = [];
  function write(...values: number[]) {
    bytes.push(...values);
  }
  function floats(...values: number[]) {
    for (const value of values) {
      const b = Buffer.alloc(4);
      b.writeFloatLE(value);
      write(...b);
    }
  }
  function int(value: number) {
    const b = Buffer.alloc(4);
    b.writeInt32LE(value);
    write(...b);
  }
  function text(value: string) {
    const b = Buffer.from(value);
    int(b.length);
    write(...b);
  }
  write(...Buffer.from('PMX '));
  floats(2);
  write(8, 1, 0, 1, 1, 1, 1, 1, 1); // UTF-8, 1-byte indices
  text('Panels');
  text('');
  text('');
  text('');

  int(8);
  for (const bone of [0, 1]) {
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ] as const) {
      floats(2 * (u + bone - 1), 1 - 2 * v, 0, 0, 0, -1, u, v);
      write(0, bone);
      floats(1);
    }
  }
  // Repeat the two quads for long material lists without adding more bones.
  const quads = Math.max(2, materials.length);
  int(quads * 6);
  for (let i = 0; i < quads; i++) {
    if (i % 2 === 0) write(0, 1, 2, 0, 2, 3);
    else write(4, 5, 6, 4, 6, 7);
  }
  int(1);
  text(texturePath);
  int(materials.length);
  for (const [panel, name] of materials.entries()) {
    text(name);
    text('');
    floats(1, 1 - (panel % 2), 1 - (panel % 2), 1); // diffuse RGBA
    floats(0, 0, 0, 1, 0, 0, 0); // specular, shininess, ambient
    write(1); // double sided
    floats(0, 0, 0, 1, 0);
    write(panel === 0 ? 0 : -1, -1, 0, 1, 0); // texture, sphere, shared toon
    text('');
    int((quads * 6) / materials.length);
  }
  const names = chain
    ? [
        'hip',
        'knee',
        'ankle',
        'footIK',
        'spare',
        'toe',
        'toeIK',
        'shoulder',
        '左腕',
        '左腕捩',
        '左ひじ',
        '左手捩',
        '左手首',
        '左ひじ補',
      ]
    : ['bone0', 'bone1'];
  const parents = [-1, 0, 1, -1, -1, 2, 3, -1, 7, 8, 9, 10, 11, 8];
  int(names.length);
  for (const [bone, name] of names.entries()) {
    text(name);
    text('');
    if (bone >= 7) floats([-0.5, -0.5, 0, 0.5, 1, 1.5, 0.5][bone - 7]!, 0, 0);
    else if (chain) floats(bone >= 5 ? 0.5 : 0, 1 - Math.min(bone, 2), 0);
    else floats(bone * 2 - 1, 0, 0);
    write(chain ? parents[bone]! : -1);
    int(bone === 3 ? 1 : bone === 6 ? 2 : 0);
    write(bone >= 7 ? 0x1a : bone === 3 || bone === 6 ? 0x3e : 0x1e, 0);
    floats(0, -1, 0);
    if (bone === 3) {
      write(2); // ankle target
      int(64);
      floats(1);
      int(2);
      write(1, 0, 0, 0); // knee and hip, unconstrained
    } else if (bone === 6) {
      write(5); // toe target, controller parented to footIK
      int(32);
      floats(1);
      int(1);
      write(2, 0);
    }
  }
  int(1);
  text('fade');
  text('');
  write(4, 8); // other panel, material morph
  int(1);
  write(materials.length - 1, 1); // additive, last material
  floats(0, 0, 0, -1);
  floats(...Array<number>(24).fill(0));
  int(0); // display frames
  int(physics ? 1 : 0);
  if (physics) {
    text('falling');
    text('');
    write(1, 0, 0xff, 0xff, 0); // second bone, group, mask, sphere
    floats(0.2, 0, 0, 1, 0, 0, 0, 0, 0); // size, position, rotation
    floats(1, 0, 0, 0, 0.5);
    write(1); // dynamic
  }
  int(0); // joints
  return Buffer.from(bytes);
}
