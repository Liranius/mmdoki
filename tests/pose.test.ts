import { readFile } from 'node:fs/promises';

import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { ImportMeshAsync } from '@babylonjs/core/Loading/sceneLoader';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Scene } from '@babylonjs/core/scene';
import { MmdAnimation } from 'babylon-mmd/esm/Loader/Animation/mmdAnimation';
import {
  MmdBoneAnimationTrack,
  MmdCameraAnimationTrack,
  MmdPropertyAnimationTrack,
} from 'babylon-mmd/esm/Loader/Animation/mmdAnimationTrack';
import { RegisterPmxLoader } from 'babylon-mmd/esm/Loader/pmxLoader.pure';
import { MmdMesh } from 'babylon-mmd/esm/Runtime/mmdMesh';
import { MmdWasmInstanceTypeSPR } from 'babylon-mmd/esm/Runtime/Optimized/InstanceType/singlePhysicsRelease';
import { GetMmdWasmInstance } from 'babylon-mmd/esm/Runtime/Optimized/mmdWasmInstance';
import {
  MmdWasmRuntime,
  MmdWasmRuntimeAnimationEvaluationType,
} from 'babylon-mmd/esm/Runtime/Optimized/mmdWasmRuntime';
import { MmdWasmPhysics } from 'babylon-mmd/esm/Runtime/Optimized/Physics/mmdWasmPhysics';
import { afterEach, expect, test } from 'vitest';

import { makePmx } from '../e2e/pmxFixture';
import { localMaterials } from '../src/scene/localMaterials';
import { createPoseLayer } from '../src/scene/pose';

const engines: NullEngine[] = [];
afterEach(() => {
  for (const engine of engines.splice(0)) engine.dispose();
});

// Use the shipped single-threaded WASM, the public PMX importer and a real
// Babylon skeleton. Nothing is fetched or cached between tests except WASM.
async function rig(physics = false) {
  const engine = new NullEngine();
  engines.push(engine);
  const scene = new Scene(engine);
  const type = new MmdWasmInstanceTypeSPR();
  const bytes = await readFile(
    'node_modules/babylon-mmd/esm/Runtime/Optimized/wasm/spr/index_bg.wasm',
  );
  await type.getWasmInstanceInner().default({ module_or_path: bytes });
  const wasm = await GetMmdWasmInstance(type);
  RegisterPmxLoader();
  const { materialBuilder } = localMaterials(new File([], 'test.pmx'), []);
  const result = await ImportMeshAsync(new Uint8Array(makePmx('', physics, !physics)), scene, {
    pluginExtension: '.pmx',
    pluginOptions: { mmdmodel: { materialBuilder } },
  });
  const root = result.meshes[0];
  if (!(root instanceof Mesh) || !MmdMesh.isMmdSkinnedMesh(root)) throw new Error('fixture');
  const { bones } = root.metadata;
  const runtime = new MmdWasmRuntime(wasm, scene, new MmdWasmPhysics(scene));
  const model = runtime.createMmdModel(root, { buildPhysics: true });
  function step() {
    runtime.beforePhysics(1000 / 60);
    runtime.afterPhysics();
  }
  function point(id: number) {
    return model.runtimeBones[id]!.getWorldTranslationToRef(Vector3.Zero());
  }
  step();
  const pose = createPoseLayer(runtime, model, bones);
  return { runtime, model, pose, step, point };
}

test('two unit-length segments have an independently controllable IK target', async () => {
  const { point, model, step } = await rig();
  expect(point(2).y).toBeCloseTo(-1);
  model.runtimeBones[3]!.linkedBone.position = new Vector3(1, 0, 0);
  step();
  expect(Vector3.Distance(point(2), new Vector3(1, 0, 0))).toBeLessThan(0.001);
});

function motion(degrees = 30) {
  const hip = new MmdBoneAnimationTrack('hip', 2);
  hip.frameNumbers.set([0, 30]);
  hip.rotations.set([
    0,
    0,
    0,
    1,
    0,
    0,
    Math.sin((degrees * Math.PI) / 360),
    Math.cos((degrees * Math.PI) / 360),
  ]);
  hip.rotationInterpolations.set([20, 107, 20, 107, 20, 107, 20, 107]);
  hip.physicsToggles.fill(1);
  const properties = new MmdPropertyAnimationTrack(1, ['footIK']);
  properties.visibles.fill(1);
  properties.getIkState(0).fill(0);
  return new MmdAnimation('motion', [hip], [], [], properties, new MmdCameraAnimationTrack(0));
}

test('baking the solved links before disabling IK preserves the knee and ankle across a fresh import', async () => {
  const { pose, point, step } = await rig();
  pose.setAxis(3, 'position', 'x', 1);
  pose.setAxis(3, 'position', 'y', 1);
  step();
  const knee = point(1),
    ankle = point(2);
  expect(Vector3.Distance(ankle, new Vector3(1, 0, 0))).toBeLessThan(0.001);
  pose.switchIk(3);
  step();
  expect(pose.ikEnabled(3)).toBe(false);
  expect(Vector3.Distance(point(1), knee)).toBeLessThan(0.00001);
  expect(Vector3.Distance(point(2), ankle)).toBeLessThan(0.00001);
  const other = await rig();
  other.pose.restore(pose.snapshot());
  other.step();
  expect(Vector3.Distance(other.point(2), ankle)).toBeLessThan(0.00001);
  other.pose.setAxis(1, 'rotation', 'z', 45);
  other.step();
  const moved = other.point(2);
  other.pose.switchIk(3);
  other.step();
  expect(other.pose.ikEnabled(3)).toBe(true);
  expect(Vector3.Distance(other.point(2), moved)).toBeLessThan(0.001);
  expect(Vector3.Distance(other.point(1), knee)).toBeLessThan(0.001);
});

test('the toe controller accounts for a moving foot parent when switching back to IK', async () => {
  const { pose, point, step } = await rig();
  pose.switchIk(3);
  pose.setAxis(1, 'rotation', 'z', 45);
  step();
  const ankle = point(2),
    toe = point(5);
  pose.switchIk(3);
  step();
  expect(Vector3.Distance(point(3), ankle)).toBeLessThan(0.00001);
  expect(Vector3.Distance(point(6), toe)).toBeLessThan(0.00001);
  expect(Vector3.Distance(point(5), toe)).toBeLessThan(0.001);
});

test('paused FK and grouped undo preserve the rest pose', async () => {
  const { pose, point, step } = await rig();
  pose.switchIk(3);
  const drag = Symbol();
  for (const angle of [10, 30, 90]) pose.setAxis(0, 'rotation', 'z', angle, drag);
  step();
  expect(Vector3.Distance(point(2), new Vector3(2, 1, 0))).toBeLessThan(0.00001);
  pose.undo();
  step();
  expect(point(2).y).toBeCloseTo(-1);
  pose.clear();
  expect(pose.ikEnabled(3)).toBe(true);
});

test('playback evaluates tracks, then user IK and rotation offsets, without accumulating untracked edits', async () => {
  const { pose, point, step, model } = await rig();
  pose.setMotion(motion());
  step();
  expect(pose.ikEnabled(3)).toBe(false);
  pose.switchIk(3);
  pose.setAxis(4, 'rotation', 'x', 10);
  await pose.togglePlayback();
  for (let i = 0; i < 30; i++) {
    const x = 0.5 + i / 60;
    pose.setAxis(3, 'position', 'x', x);
    pose.setAxis(3, 'position', 'y', 1);
    step();
    expect(pose.ikEnabled(3)).toBe(true);
    expect(Vector3.Distance(point(2), new Vector3(x, 0, 0))).toBeLessThan(0.002);
    expect(model.runtimeBones[4]!.linkedBone.rotationQuaternion.x).toBeCloseTo(
      Math.sin(Math.PI / 36),
      6,
    );
  }
  await pose.togglePlayback();
  expect(pose.frame).toBeCloseTo(15);
  pose.clear();
  step();
  expect(pose.ikEnabled(3)).toBe(false);
  expect(point(2).x).toBeCloseTo(2 * Math.sin(Math.PI / 12), 3);
  expect(model.runtimeBones[4]!.linkedBone.rotationQuaternion.x).toBe(0);
  pose.setAxis(0, 'rotation', 'z', 75);
  step();
  expect(point(2).x).toBeCloseTo(2, 4);
  pose.setMotion(motion(-30));
  await pose.seek(30);
  step();
  expect(point(2).x).toBeCloseTo(Math.SQRT2, 4);
  pose.setMotion();
  pose.clear();
  step();
  expect(point(2).y).toBeCloseTo(-1);
  expect(model.runtimeAnimations.size).toBe(1);
});

test('disabling a solver without first baking its links loses the solved pose', async () => {
  const { model, point, step, pose } = await rig();
  pose.setAxis(3, 'position', 'x', 1);
  pose.setAxis(3, 'position', 'y', 1);
  step();
  const solved = point(2);
  model.ikSolverStates[0] = 0;
  step();
  expect(Vector3.Distance(solved, point(2))).toBeGreaterThan(1);
});

test('buffered results lag behind a live target by one frame', async () => {
  const { runtime, model, point, step } = await rig();
  runtime.evaluationType = MmdWasmRuntimeAnimationEvaluationType.Buffered;
  step();
  step();
  model.runtimeBones[3]!.linkedBone.position = new Vector3(1, 0, 0);
  step();
  expect(point(2).x).toBeCloseTo(0);
  step();
  expect(point(2).x).toBeCloseTo(1, 3);
});

test('Bullet hands a dynamic bone to a local edit and can resume gravity', async () => {
  const { model, pose, point, step, runtime } = await rig(true);
  for (let i = 0; i < 20; i++) step();
  expect(point(1).y).toBeLessThan(0);
  model.rigidBodyStates[0] = 0;
  pose.setAxis(1, 'position', 'y', 1);
  runtime.initializeMmdModelPhysics(model);
  step();
  expect(point(1).y).toBeCloseTo(1);
  model.rigidBodyStates[0] = 1;
  runtime.initializeMmdModelPhysics(model);
  for (let i = 0; i < 20; i++) step();
  expect(point(1).y).toBeLessThan(1);
});
