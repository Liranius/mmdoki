import {
  Uint8ArrayReader,
  Uint8ArrayWriter,
  ZipWriter,
  type ZipWriterConstructorOptions,
} from '@zip.js/zip.js/lib/zip-core-native.js';

// Test archives contain only program-generated data and never ship with the app.
export async function makeZip(
  files: Record<string, Uint8Array>,
  options: ZipWriterConstructorOptions = {},
) {
  const writer = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false, ...options });
  for (const [name, data] of Object.entries(files)) {
    await writer.add(name, new Uint8ArrayReader(data));
  }
  return Buffer.from(await writer.close());
}
