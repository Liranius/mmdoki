import type { IMmdMaterialBuilder } from 'babylon-mmd/esm/Loader/IMmdMaterialBuilder';
import { MmdMaterialRenderMethod } from 'babylon-mmd/esm/Loader/materialBuilderBase';
import { MmdStandardMaterialBuilder } from 'babylon-mmd/esm/Loader/mmdStandardMaterialBuilder';
import { PmxObject } from 'babylon-mmd/esm/Loader/Parser/pmxObject';
import type { IArrayBufferFile } from 'babylon-mmd/esm/Loader/referenceFileResolver';

import { type ModelFile, textureResolver } from './localFiles';

export function localMaterials(model: ModelFile, files: readonly ModelFile[]) {
  const resolve = textureResolver(model, files);
  const missing = new Set<string>();
  const builder = new MmdStandardMaterialBuilder();
  // Preserve PMX draw order and fractional texture alpha without GPU readback.
  builder.renderMethod = MmdMaterialRenderMethod.DepthWriteAlphaBlending;

  const materialBuilder: IMmdMaterialBuilder = {
    async buildMaterials(id, materials, textures, paths, _root, fileId, _files, ...context) {
      const used = new Set<number>();
      for (const material of materials) {
        used.add(material.textureIndex);
        if (material.sphereTextureMode !== PmxObject.Material.SphereTextureMode.Off) {
          used.add(material.sphereTextureIndex);
        }
        if (!material.isSharedToonTexture) used.add(material.toonTextureIndex);
      }

      // The engine can fall back to fetching unresolved paths. Only hand it local
      // buffer keys, with a disabled image index for every unavailable texture.
      const buffers: IArrayBufferFile[] = [];
      const loaded = new Map<ModelFile, string>();
      const keys: string[] = [];
      const local = textures.map((texture) => ({ ...texture, imagePathIndex: -1 }));
      for (const i of used) {
        const path = paths[i];
        if (!path) continue;
        const file = resolve(path);
        if (!file) continue;
        try {
          let relativePath = loaded.get(file);
          if (!relativePath) {
            const extension = /\.[a-z0-9]+$/i.exec(file.name)?.[0] ?? '';
            relativePath = 'texture-' + i + extension.toLowerCase();
            buffers.push({ relativePath, mimeType: file.type, data: await file.arrayBuffer() });
            loaded.set(file, relativePath);
          }
          keys[i] = relativePath;
          local[i]!.imagePathIndex = i;
        } catch (error) {
          if (error instanceof DOMException && error.name === 'AbortError') throw error;
          missing.add(path);
        }
      }

      // Check the actual material too, so a file that failed to decode is reported.
      builder.afterBuildSingleMaterial = (material, _, info) => {
        function check(index: number, loaded: boolean) {
          const path = paths[index];
          if (path && !loaded) missing.add(path);
        }
        check(info.textureIndex, !!material.diffuseTexture);
        if (info.sphereTextureMode !== PmxObject.Material.SphereTextureMode.Off) {
          check(info.sphereTextureIndex, !!material.sphereTexture);
        }
        if (!info.isSharedToonTexture) check(info.toonTextureIndex, !!material.toonTexture);
      };
      return builder.buildMaterials(id, materials, local, keys, '', fileId, buffers, ...context);
    },
  };
  return { materialBuilder, missing };
}
