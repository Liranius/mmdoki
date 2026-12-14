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
import { createPoseLayer } from './pose';
import { createPoseEditor, type PoseEditor } from './poseEditor';

export interface ModelInfo {
  name: string;
  rigidBodies: number;
  missing: string[];
  editor: PoseEditor;
  materials: { readonly name: string; hidden: boolean }[];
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
  const bytes = await file.arrayBuffer();
  const result = await ImportMeshAsync(new Uint8Array(bytes), scene, {
    pluginExtension: '.pmx',
    pluginOptions: {
      // Keep one child mesh per PMX material, even on single-material models.
      mmdmodel: {
        materialBuilder,
        boundingBoxMargin: 0,
        optimizeSubmeshes: true,
        optimizeSingleMaterialModel: false,
      },
    },
  });
  const root = result.meshes[0];
  if (!(root instanceof Mesh) || !MmdMesh.isMmdSkinnedMesh(root)) {
    throw new Error('Invalid PMX root');
  }
  const { meshes, materials, bones, rigidBodies, joints } = root.metadata;
  const bounds = meshBounds(meshes);
  // A different model can reuse every joint name. Only match exact PMX data.
  const modelKey = crypto.subtle
    ? new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).join('-')
    : Symbol();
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
    editor: createPoseEditor(
      scene,
      createPoseLayer(runtime, model, bones, rigidBodies),
      modelKey,
      Math.max(...bounds.size.asArray()),
    ),
    name: file.name,
    rigidBodies: model.rigidBodyStates.length,
    missing: [...missing],
    // VMD controls visibility and Morph controls alpha/isVisible. Keep those
    // channels live while the user excludes a mesh from rendering.
    materials: meshes.map((mesh, index) => ({
      name: materials[index]!.name.trim() || '未命名材质',
      get hidden() {
        return !mesh.isEnabled(false);
      },
      set hidden(value: boolean) {
        mesh.setEnabled(!value);
      },
    })),
  };
  function modelStats() {
    return {
      runtime: 'SPR',
      triangles: meshes.reduce((sum, mesh) => sum + mesh.getTotalIndices() / 3, 0),
      bones: bones.length,
      rigidBodies: info.rigidBodies,
      joints: joints.length,
      selfJoints: joints.filter(
        ({ rigidbodyIndexA: a, rigidbodyIndexB: b }) => a === b && a >= 0 && a < rigidBodies.length,
      ).length,
      materials: materials.length,
      playing: info.editor.pose.playing,
      motionFrames: info.editor.pose.duration,
    };
  }
  return { bounds, materials, info, resetPhysics, modelStats, memory: wasm.memory };
}
