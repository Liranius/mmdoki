import { expect, test } from 'vitest';

import { filePath, modelChoices, textureResolver } from '../src/scene/localFiles';

function entry(path: string) {
  const file = new File([], path.split('/').at(-1)!);
  return Object.defineProperty(file, 'webkitRelativePath', { value: path });
}

test('the picker lists PMX and ZIP candidates and preserves their directory names', () => {
  const files = [
    '包/部件.pmx',
    '包/角色/主.PMX',
    '包/tex/a.png',
    '包/主.pmx.txt',
    '包/内层.ZiP',
  ].map(entry);
  expect(modelChoices(files).map(filePath)).toEqual([
    '包/部件.pmx',
    '包/角色/主.PMX',
    '包/内层.ZiP',
  ]);
});

test('texture references are relative to the chosen PMX, including sibling folders', () => {
  const model = entry('包/モデル/主.pmx');
  const skin = entry('包/モデル/Tex/肌.png');
  const shared = entry('包/tex/肌.png');
  const resolve = textureResolver(model, [model, skin, shared]);
  expect(resolve('.\\tex\\肌.PNG')).toBe(skin);
  expect(resolve('../tex/肌.png')).toBe(shared);
  expect(resolve('tex/../Tex//肌.png')).toBe(skin);
  expect(resolve('肌.png')).toBeUndefined();
  expect(resolve('../../包/tex/肌.png')).toBeUndefined();
});

test('a bare reference can use a unique nested texture but an explicit directory wins', () => {
  const model = entry('包/主.pmx');
  const nested = entry('包/spa/hair_s.bmp');
  const exact = entry('包/hair_s.bmp');
  expect(textureResolver(model, [nested])('hair_s.bmp')).toBe(nested);
  expect(textureResolver(model, [nested])('wrong/hair_s.bmp')).toBeUndefined();
  expect(textureResolver(model, [nested, exact])('hair_s.bmp')).toBe(exact);
});

test('flat selections match unique, normalized filenames without resolving absolute URLs', () => {
  const model = new File([], 'test.pmx');
  const skin = new File([], 'が.png');
  const resolve = textureResolver(model, [
    model,
    skin,
    new File([], 'a.bmp'),
    new File([], 'A.bmp'),
  ]);
  expect(resolve('tex/か\u3099.PNG')).toBe(skin);
  for (const path of [
    'a.bmp',
    '/が.png',
    '\\\\share\\が.png',
    'C:\\が.png',
    'https://example.org/が.png',
    'data:が.png',
    'test.pmx',
  ]) {
    expect(resolve(path)).toBeUndefined();
  }
});
