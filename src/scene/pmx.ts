import { ImportMeshAsync } from '@babylonjs/core/Loading/sceneLoader';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';
import 'babylon-mmd/esm/Loader/mmdModelLoader.types';
import 'babylon-mmd/esm/Loader/mmdOutlineRenderer';
import { RegisterDxBmpTextureLoader } from 'babylon-mmd/esm/Loader/registerDxBmpTextureLoader';
import { MmdMesh } from 'babylon-mmd/esm/Runtime/mmdMesh';
import { MmdStandardMaterialProxy } from 'babylon-mmd/esm/Runtime/mmdStandardMaterialProxy';
import { MmdWasmInstanceTypeSPR } from 'babylon-mmd/esm/Runtime/Optimized/InstanceType/singlePhysicsRelease';
import { GetMmdWasmInstance } from 'babylon-mmd/esm/Runtime/Optimized/mmdWasmInstance';
import { MmdWasmRuntime } from 'babylon-mmd/esm/Runtime/Optimized/mmdWasmRuntime';
import { MmdWasmPhysics } from 'babylon-mmd/esm/Runtime/Optimized/Physics/mmdWasmPhysics';
import wasmUrl from 'babylon-mmd/esm/Runtime/Optimized/wasm/spr/index_bg.wasm?url';

import type { ModelFile } from './localFiles';
import { localMaterials } from './localMaterials';

export interface ModelInfo {
  name: string;
  rigidBodies: number;
  missing: string[];
}

async function initializeWasm() {
  const type = new MmdWasmInstanceTypeSPR();
  // Vite's dev prebundle relocates the JS glue. Resolve the binary through Vite
  // before entering the runtime's shared instance cache so failed fetches can retry.
  await type.getWasmInstanceInner().default({ module_or_path: wasmUrl });
  return GetMmdWasmInstance(type);
}

let wasmInstance: ReturnType<typeof initializeWasm> | undefined;

function loadPhysics() {
  // A cancelled import may still be waiting for the same WASM binary.
  wasmInstance ??= initializeWasm().catch((error: unknown) => {
    wasmInstance = undefined;
    throw error;
  });
  return wasmInstance;
}

function meshBounds(meshes: readonly Mesh[]) {
  const min = new Vector3(Infinity, Infinity, Infinity);
  const max = min.negate();
  for (const mesh of meshes) {
    if (!mesh.getTotalVertices() || !mesh.isVisible) continue;
    const box = mesh.getBoundingInfo();
    min.minimizeInPlace(box.minimum);
    max.maximizeInPlace(box.maximum);
  }
  const size = max.subtract(min);
  if (!Number.isFinite(size.length()) || size.length() === 0) {
    throw new Error('PMX has no visible geometry');
  }
  return { center: Vector3.Center(min, max), size };
}

export async function loadPmx(scene: Scene, file: ModelFile, files: readonly ModelFile[]) {
  RegisterDxBmpTextureLoader();
  const { materialBuilder, missing } = localMaterials(file, files);
  const result = await ImportMeshAsync(new Uint8Array(await file.arrayBuffer()), scene, {
    pluginExtension: '.pmx',
    pluginOptions: { mmdmodel: { materialBuilder, boundingBoxMargin: 0 } },
  });
  const root = result.meshes[0];
  if (!(root instanceof Mesh) || !MmdMesh.isMmdSkinnedMesh(root)) {
    throw new Error('Invalid PMX root');
  }
  const { meshes, materials } = root.metadata;
  const bounds = meshBounds(meshes);
  const wasm = await loadPhysics();
  if (scene.isDisposed) throw new Error('Scene disposed');
  // The scene owns this runtime, including its render observers and Bullet world.
  const runtime = new MmdWasmRuntime(wasm, scene, new MmdWasmPhysics(scene));
  const model = runtime.createMmdModel(root, {
    buildPhysics: true,
    materialProxyConstructor: MmdStandardMaterialProxy,
  });
  runtime.register(scene);
  const resetPhysics = () => runtime.initializeMmdModelPhysics(model);
  const info: ModelInfo = {
    name: file.name,
    rigidBodies: model.rigidBodyStates.length,
    missing: [...missing],
  };
  return { bounds, materials, info, resetPhysics };
}
