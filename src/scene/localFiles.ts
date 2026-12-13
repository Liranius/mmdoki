// ZIP entries expose the same lazy read operation as a local File. Each archive
// has its own file list and root, even when nested packages use identical names.
export type ModelFile =
  | File
  | {
      name: string;
      relativePath: string;
      type: string;
      arrayBuffer(): Promise<ArrayBuffer>;
    };

export class ArchiveError extends Error {}

export function filePath(file: ModelFile) {
  return 'relativePath' in file ? file.relativePath : file.webkitRelativePath || file.name;
}

export function isZip(file: ModelFile) {
  return /\.zip$/i.test(file.name);
}

export function modelChoices(files: readonly ModelFile[]) {
  return files.filter((file) => /\.pmx$/i.test(file.name) || isZip(file));
}

function key(path: string) {
  return path.normalize('NFC').toUpperCase();
}

// Folder selection preserves the tree. A multiple-file picker only supplies names.
export function textureResolver(model: ModelFile, files: readonly ModelFile[]) {
  const directory = filePath(model).split('/').slice(0, -1);
  const index = new Map<string, ModelFile | null>();
  const byName = new Map<string, ModelFile | null>();
  for (const file of files) {
    if (file === model || isZip(file) || /\.pmx$/i.test(file.name)) continue;
    const path = key(filePath(file));
    index.set(path, index.has(path) ? null : file);
    const name = key(file.name);
    byName.set(name, byName.has(name) ? null : file);
  }

  return (reference: string) => {
    const path = reference.replaceAll('\\', '/');
    if (path.startsWith('/') || path.includes(':') || path.includes('\0')) return;
    const parts = [...directory];
    for (const segment of path.split('/')) {
      if (!segment || segment === '.') continue;
      if (segment === '..') {
        // The first component is the folder the user picked.
        if (parts.length <= 1) return;
        parts.pop();
      } else {
        parts.push(segment);
      }
    }
    const name = parts.at(-1);
    if (!name) return;
    const exact = index.get(key(parts.join('/')));
    if (exact !== undefined) return exact ?? undefined;
    // Some PMX files omit the texture's subfolder. Never guess between duplicates.
    if (!directory.length || !path.includes('/')) return byName.get(key(name)) ?? undefined;
  };
}
