import { expect, test } from 'vitest';

import { filePath, modelChoices, textureResolver } from '../src/scene/localFiles';
import { openArchive } from '../src/scene/zip';
import { makeZip } from './zipFixture';

const data = Buffer.from('example');

function read(bytes: Uint8Array<ArrayBuffer>, signal = new AbortController().signal) {
  return openArchive(new File([bytes], '模型包.zip'), signal);
}

test('stored entries resolve within their ZIP and ignore macOS metadata and directory separators', async () => {
  const archive = await read(
    await makeZip(
      {
        '__MACOSX/._主.pmx': data,
        'モデル/主.pmx': data,
        'tex\\肌.PNG': data,
        'モデル/肌.PNG': Buffer.from('wrong'),
      },
      { level: 0 },
    ),
  );
  const files = archive.files();
  const models = modelChoices(files);
  expect(models.map(filePath)).toEqual(['模型包.zip/モデル/主.pmx']);
  const resolve = textureResolver(models[0]!, files);
  expect(Buffer.from(await resolve('../tex/肌.png')!.arrayBuffer())).toEqual(data);
  expect(resolve('../../tex/肌.png')).toBeUndefined();
  await archive.close();
});

test.each([
  { encoding: 'gb18030', name: '模型', bytes: 'c4a3d0cd' },
  { encoding: 'shift_jis', name: 'モデル', bytes: '83828366838b' },
] as const)(
  'unmarked $encoding filenames can be decoded again without extracting files',
  async ({ encoding, name, bytes }) => {
    const zip = await makeZip(
      { 'model.pmx': data },
      {
        useUnicodeFileNames: false,
        encodeText: (_, type) =>
          type === 'filename'
            ? Buffer.concat([Buffer.from(bytes, 'hex'), Buffer.from('.pmx')])
            : undefined,
      },
    );
    const archive = await read(zip);
    expect(archive.encoding).toBe(encoding);
    expect(archive.files(encoding)[0]?.name).toBe(name + '.pmx');
    expect(archive.files(encoding === 'shift_jis' ? 'gb18030' : 'shift_jis')[0]?.name).not.toBe(
      name + '.pmx',
    );
    await archive.close();
  },
);

test('CRC is checked on demand, so a corrupt unused item does not block an intact PMX', async () => {
  const bytes = await makeZip({ 'broken.pmx': data, 'ok.pmx': data }, { level: 0 });
  const offset = bytes.indexOf(data);
  expect(offset).toBeGreaterThan(0);
  bytes[offset] = 0;
  const archive = await read(bytes);
  const [bad, good] = archive.files();
  expect(Buffer.from(await good!.arrayBuffer())).toEqual(data);
  await expect(bad!.arrayBuffer()).rejects.toThrow('broken.pmx');
  await archive.close();
});

test('a cancelled selection cannot open or extract an entry', async () => {
  const bytes = await makeZip({ 'main.pmx': data });
  const selection = new AbortController();
  const archive = await read(bytes, selection.signal);
  selection.abort();
  await expect(archive.files()[0]!.arrayBuffer()).rejects.toMatchObject({ name: 'AbortError' });
  await expect(read(bytes, selection.signal)).rejects.toMatchObject({ name: 'AbortError' });
  await archive.close();
});

test('an encrypted entry is rejected without a password prompt', async () => {
  const archive = await read(await makeZip({ 'locked.pmx': data }, { password: 'test' }));
  await expect(archive.files()[0]!.arrayBuffer()).rejects.toThrow('加密文件');
  await archive.close();
});

test('nested ZIPs share a cumulative budget, including the inner ZIP itself', async () => {
  const inner = await makeZip({ 'a.pmx': data, 'b.pmx': data, 'c.pmx': data, 'd.pmx': data });
  const signature = Buffer.from('504b0102', 'hex');
  let header = -1;
  for (let i = 0; i < 4; i++) {
    header = inner.indexOf(signature, header + 1);
    expect(header).toBeGreaterThan(0);
    inner.writeUInt32LE(128 * 1024 * 1024, header + 24);
  }
  const outer = await read(await makeZip({ 'inner.zip': inner }));
  await expect(openArchive(outer.files()[0]!, new AbortController().signal, outer)).rejects.toThrow(
    '512 MiB',
  );
  await outer.close();
});

test('rejects invalid ZIP data, parent paths and oversized declarations before extraction', async () => {
  await expect(read(data)).rejects.toThrow('无法打开');
  const unsafe = await makeZip({ '../unrelated.pmx': data });
  await expect(read(unsafe)).rejects.toThrow('无法打开');
  const huge = await makeZip({ 'main.pmx': data });
  // Central directory uncompressed size field. No large allocation in the fixture.
  const header = huge.indexOf(Buffer.from('504b0102', 'hex'));
  expect(header).toBeGreaterThan(0);
  huge.writeUInt32LE(129 * 1024 * 1024, header + 24);
  await expect(read(huge)).rejects.toThrow('128 MiB');
});

test('nested archives stop at the third level and keep their own resource scope', async () => {
  const signal = new AbortController().signal;
  let bytes = await makeZip({ 'main.pmx': data });
  for (let i = 0; i < 3; i++) bytes = await makeZip({ 'inner.zip': bytes });
  const outer = await read(bytes, signal);
  const second = await openArchive(outer.files()[0]!, signal, outer);
  const third = await openArchive(second.files()[0]!, signal, second);
  await expect(openArchive(third.files()[0]!, signal, third)).rejects.toThrow('3 层');
  await Promise.all([outer.close(), second.close(), third.close()]);
});
