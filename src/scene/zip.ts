import {
  BlobReader,
  type FileEntry,
  Uint8ArrayReader,
  ZipReader,
} from '@zip.js/zip.js/lib/zip-core-native.js';

import { ArchiveError, type ModelFile } from './localFiles';

const MiB = 1024 * 1024;
const maxEntries = 2048;
const maxDepth = 3;
const maxFile = 128 * MiB;
const maxTotal = 512 * MiB;
export type Encoding = 'gb18030' | 'shift_jis';

function legacyName(entry: FileEntry) {
  return !entry.filenameUTF8 && entry.rawFilename.some((byte) => byte > 127);
}

// UTF-8 and Unicode path extra fields are already handled by zip.js. Only guess
// for unmarked legacy bytes, and allow the user to correct ambiguous names.
function guessEncoding(entries: FileEntry[]): Encoding | undefined {
  const legacy = entries.filter(legacyName);
  if (!legacy.length) return;
  const score = (encoding: Encoding) => {
    const decoder = new TextDecoder(encoding);
    let points = 0;
    for (const entry of legacy) {
      const name = decoder.decode(entry.rawFilename);
      if (name.includes('\ufffd')) points -= 10;
      if (/[\u3041-\u3096\u30a1-\u30fa]/u.test(name)) points++;
    }
    return points;
  };
  return score('shift_jis') > score('gb18030') ? 'shift_jis' : 'gb18030';
}

function normalizePath(name: string) {
  const path = name.replaceAll('\\', '/');
  const parts = path.split('/');
  if (path.startsWith('/') || path.includes(':') || path.includes('\0') || parts.includes('..')) {
    throw new ArchiveError('ZIP 内含无效路径。请解压后选择模型文件夹。');
  }
  return parts.filter((part) => part && part !== '.').join('/');
}

async function readEntry(entry: FileEntry, name: string, signal: AbortSignal) {
  signal.throwIfAborted();
  if (entry.encrypted) throw new ArchiveError('无法读取加密文件「' + name + '」。请解密后再导入。');
  // Reserve only the validated size. TypedArray.set also rejects output that
  // grows beyond it, even when the directory understates the size.
  const buffer = new Uint8Array(entry.uncompressedSize);
  let offset = 0;
  try {
    await entry.getData(
      new WritableStream<Uint8Array>({
        write(chunk) {
          buffer.set(chunk, offset);
          offset += chunk.length;
        },
      }),
      { signal, checkCrc32: true },
    );
    if (offset !== buffer.length) throw new Error('Unexpected ZIP entry size');
    return buffer.buffer;
  } catch (error) {
    signal.throwIfAborted();
    throw new ArchiveError('ZIP 中的「' + name + '」读取失败。请检查压缩包或解压后重试。', {
      cause: error,
    });
  }
}

export interface Archive {
  depth: number;
  total: number;
  encoding?: Encoding;
  files(encoding?: Encoding): ModelFile[];
  close(): Promise<void>;
}

export async function openArchive(
  source: ModelFile,
  signal: AbortSignal,
  parent?: Archive,
): Promise<Archive> {
  signal.throwIfAborted();
  const depth = (parent?.depth ?? 0) + 1;
  if (depth > maxDepth) throw new ArchiveError('最多打开 3 层 ZIP。请解压后选择内层压缩包。');
  if (source instanceof File && source.size > 256 * MiB) {
    throw new ArchiveError('ZIP 超过 256 MiB。请解压后选择模型文件夹。');
  }
  const input =
    source instanceof File
      ? new BlobReader(source)
      : new Uint8ArrayReader(new Uint8Array(await source.arrayBuffer()));
  const reader = new ZipReader<Blob | Uint8Array>(input, { useWebWorkers: false });
  try {
    const entries: FileEntry[] = [];
    let count = 0;
    let total = parent?.total ?? 0;
    for await (const entry of reader.getEntriesGenerator()) {
      signal.throwIfAborted();
      if (++count > maxEntries)
        throw new ArchiveError('ZIP 超过 2048 个条目。请解压后选择模型文件夹。');
      if (entry.directory || entry.symlink) continue;
      total += entry.uncompressedSize;
      if (
        !Number.isSafeInteger(entry.uncompressedSize) ||
        entry.uncompressedSize < 0 ||
        entry.uncompressedSize > maxFile ||
        total > maxTotal
      ) {
        throw new ArchiveError(
          'ZIP 解压后单个文件超过 128 MiB 或累计超过 512 MiB。请解压后选择模型文件夹。',
        );
      }
      entries.push(entry);
    }
    const encoding = guessEncoding(entries);
    return {
      depth,
      total,
      encoding,
      files(selected = encoding) {
        const decoder = new TextDecoder(selected);
        const files: ModelFile[] = [];
        for (const entry of entries) {
          const path = normalizePath(
            legacyName(entry) ? decoder.decode(entry.rawFilename) : entry.filename,
          );
          const name = path.split('/').at(-1);
          if (!name || path.startsWith('__MACOSX/') || name.startsWith('._')) continue;
          files.push({
            name,
            relativePath: source.name + '/' + path,
            type: '',
            arrayBuffer: () => readEntry(entry, name, signal),
          });
        }
        return files;
      },
      close: () => reader.close(),
    };
  } catch (error) {
    await reader.close();
    signal.throwIfAborted();
    if (error instanceof ArchiveError) throw error;
    throw new ArchiveError('无法打开「' + source.name + '」。请检查 ZIP 是否完整，或解压后导入。', {
      cause: error,
    });
  }
}
