import { Space } from '@babylonjs/core/Maths/math.axis';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { MmdAnimation } from 'babylon-mmd/esm/Loader/Animation/mmdAnimation';
import type { MmdModelMetadata } from 'babylon-mmd/esm/Loader/mmdModelMetadata';
import { PmxObject } from 'babylon-mmd/esm/Loader/Parser/pmxObject';
import type { IMmdBindableModelAnimation } from 'babylon-mmd/esm/Runtime/Animation/IMmdBindableAnimation';
import { MmdRuntimeModelAnimation } from 'babylon-mmd/esm/Runtime/Animation/mmdRuntimeModelAnimation.pure';
import type { IMmdRuntimeBone } from 'babylon-mmd/esm/Runtime/IMmdRuntimeBone';
import type { MmdWasmModel } from 'babylon-mmd/esm/Runtime/Optimized/mmdWasmModel';
import {
  MmdWasmRuntimeAnimationEvaluationType,
  type MmdWasmRuntime,
} from 'babylon-mmd/esm/Runtime/Optimized/mmdWasmRuntime';

import { type ArmTarget, captureArm, findArms, solveArm } from './armIk';

export type Axis = 'x' | 'y' | 'z';
export type Channel = 'rotation' | 'position';
interface Offset {
  rotation: Quaternion;
  angles: Vector3;
  position: Vector3;
  ik?: boolean;
  arm?: ArmTarget;
}

// Entries are replaced, never mutated. Snapshots hold only local offsets, not
// model references or the inherited/physics contributions from a solved frame.
export type Pose = ReadonlyMap<number, Offset>;
const neutral: Offset = {
  rotation: Quaternion.Identity(),
  angles: Vector3.Zero(),
  position: Vector3.Zero(),
};
const radians = Math.PI / 180;

function inverseParent(bone: IMmdRuntimeBone) {
  return bone.parentBone?.getWorldMatrixToRef(Matrix.Identity()).invert() ?? Matrix.Identity();
}

function offsetRotation(rotation: Quaternion) {
  return { rotation, angles: rotation.toEulerAngles().scale(1 / radians) };
}

export function createPoseLayer(
  runtime: MmdWasmRuntime,
  model: MmdWasmModel,
  metadata: MmdModelMetadata['bones'],
  bodies: MmdModelMetadata['rigidBodies'],
) {
  runtime.evaluationType = MmdWasmRuntimeAnimationEvaluationType.Immediate;
  const bones = model.runtimeBones;
  const flag = PmxObject.Bone.Flag;
  const controls = new Map<number, number>();
  for (const [id, bone] of metadata.entries()) {
    if (
      bones[id]!.ikSolverIndex < 0 ||
      !bone.ik ||
      !bones[bone.ik.target] ||
      bone.ik.links.some((link) => !bones[link.target])
    )
      continue;
    controls.set(id, id);
    for (const link of bone.ik.links) controls.set(link.target, id);
  }
  const arms = findArms(metadata, bodies);
  for (const arm of arms.values()) {
    if (!captureArm(bones, arm)) {
      arms.delete(arm.wrist);
      continue;
    }
    for (const id of [arm.upper, arm.elbow, arm.wrist]) controls.set(id, arm.wrist);
  }
  const solvedOffsets = new Map<number, Quaternion>();
  const limited = new Set<number>();
  const joints = bones.flatMap((bone, id) => {
    const rotate = !!(bone.flag & flag.IsRotatable);
    const move = !!(bone.flag & flag.IsMovable);
    if (!rotate && !move) return [];
    return [
      {
        id,
        name: bone.name,
        rotate,
        move,
        visible: !!(bone.flag & flag.IsVisible),
        ik: bone.ikSolverIndex >= 0 && !!metadata[id]?.ik,
        controller: controls.get(id),
        arm: arms.has(controls.get(id) ?? -1),
        afterPhysics: bone.transformAfterPhysics,
      },
    ];
  });
  const history: Pose[] = [];
  let edits: Pose = new Map();
  let applied: Pose = new Map();
  let group: symbol | undefined;
  const rest = bones.map((bone) => bone.linkedBone.getRestMatrix().getTranslation());
  const offset = (id: number) => edits.get(id) ?? neutral;
  const point = (id: number) => bones[id]!.getWorldTranslationToRef(Vector3.Zero());
  const position = (id: number) => offset(id).arm?.delta ?? offset(id).position;

  // Keep the original motion separate from the local rotation we would need
  // if the user released this target and continued editing in FK.
  function writeSolved(id: number, rotation: Quaternion) {
    const linked = bones[id]!.linkedBone;
    const base = linked.rotationQuaternion.multiply(offset(id).rotation.conjugate());
    solvedOffsets.set(id, base.conjugate().multiply(rotation).normalize());
    linked.setRotationQuaternion(rotation, Space.LOCAL);
  }

  // Reset last frame's edits even if just removed. A trackless joint must
  // never use its previously edited rotation as the next input.
  function evaluate(source: (() => void) | undefined) {
    for (const id of solvedOffsets.keys()) {
      bones[id]!.linkedBone.setRotationQuaternion(neutral.rotation, Space.LOCAL);
    }
    solvedOffsets.clear();
    limited.clear();
    for (const [id, edit] of applied) {
      const bone = bones[id]!;
      bone.linkedBone.position = rest[id]!;
      bone.linkedBone.setRotationQuaternion(neutral.rotation, Space.LOCAL);
      if (edit.ik !== undefined) model.ikSolverStates[bone.ikSolverIndex] = 1;
    }
    source?.();
    for (const [id, edit] of edits) {
      const bone = bones[id]!;
      const linked = bone.linkedBone;
      linked.position = linked.position.add(edit.position);
      linked.setRotationQuaternion(linked.rotationQuaternion.multiply(edit.rotation), Space.LOCAL);
      if (edit.ik !== undefined) model.ikSolverStates[bone.ikSolverIndex] = Number(edit.ik);
    }
    // Evaluate after all offsets, including the two twist bones. The solver
    // only writes local rotations, never a translation on the wrist.
    for (const [id, arm] of arms) {
      const target = edits.get(id)?.arm;
      if (!target) continue;
      const solution = solveArm(bones, arm, target);
      if (!solution) continue;
      if (solution.limited) limited.add(id);
      writeSolved(arm.upper, solution.upper);
      writeSolved(arm.elbow, solution.lower);
    }
    applied = edits;
  }

  function bind(motion?: MmdAnimation) {
    const animation: IMmdBindableModelAnimation = {
      name: motion?.name ?? 'pose',
      startFrame: motion?.startFrame ?? 0,
      endFrame: motion?.endFrame ?? 0,
      createRuntimeModelAnimation(target) {
        const source = motion && MmdRuntimeModelAnimation.Create(motion, target);
        return {
          animation,
          animate(frame) {
            evaluate(source ? () => source.animate(frame) : undefined);
          },
          induceMaterialRecompile(update, logger) {
            source?.induceMaterialRecompile(update, logger);
          },
        };
      },
    };
    return model.createRuntimeAnimation(animation);
  }

  let handle = bind();
  model.setRuntimeAnimation(handle);
  function refresh() {
    // No audio player is attached. Forced JS evaluation writes the input now,
    // and the next scene update solves IK and physics even while paused.
    void runtime.seekAnimation(runtime.currentFrameTime, true);
  }

  function replace(next: Pose, gesture?: symbol) {
    if (!gesture || group !== gesture) {
      if (history.length >= 50) history.shift();
      history.push(edits);
    }
    group = gesture;
    edits = next;
    refresh();
  }

  function update(id: number, changes: Partial<Offset>, gesture?: symbol) {
    replace(new Map(edits).set(id, { ...offset(id), ...changes }), gesture);
  }

  function moveTo(id: number, value: Vector3, gesture?: symbol) {
    const arm = offset(id).arm;
    update(id, arm ? { arm: { ...arm, delta: value } } : { position: value }, gesture);
  }

  function setAxis(id: number, channel: Channel, axis: Axis, value: number, gesture?: symbol) {
    if (!Number.isFinite(value)) return;
    const edit = offset(id);
    if (channel === 'position') {
      const next = position(id).clone();
      next[axis] = value;
      moveTo(id, next, gesture);
    } else {
      const angles = edit.angles.clone();
      angles[axis] = value;
      update(id, { angles, rotation: Quaternion.FromEulerVector(angles.scale(radians)) }, gesture);
    }
  }

  function ikEnabled(id: number) {
    if (arms.has(id)) return !!offset(id).arm;
    return !!model.ikSolverStates[bones[id]!.ikSolverIndex];
  }

  function switchIk(id: number) {
    const arm = arms.get(id);
    if (arm) {
      if (!offset(id).arm) {
        const target = captureArm(bones, arm);
        if (target) update(id, { arm: target });
      } else {
        const next = new Map(edits);
        next.set(id, { ...offset(id), arm: undefined });
        for (const joint of [arm.upper, arm.elbow]) {
          const rotation = solvedOffsets.get(joint);
          if (rotation) next.set(joint, { ...offset(joint), ...offsetRotation(rotation) });
        }
        replace(next);
      }
      return;
    }
    const ik = metadata[id]?.ik;
    if (!ik || !controls.has(id) || bones[id]!.ikSolverIndex < 0) return;
    const enable = !ikEnabled(id);
    const next = new Map(edits);
    // A foot controller and a toe controller solve successively. Preserve
    // both end points when the second chain starts at the first one's tip.
    const controllers = [
      id,
      ...metadata.flatMap((bone, index) =>
        index !== id &&
        controls.has(index) &&
        bone.ik?.links.some((link) => link.target === ik.target)
          ? [index]
          : [],
      ),
    ];
    const rootShift = point(ik.target).subtract(point(id));
    for (const controller of controllers) {
      const chain = metadata[controller]!.ik!;
      const control = bones[controller]!;
      if (control.ikSolverIndex < 0 || ikEnabled(controller) === enable) continue;
      const edit = offset(controller);
      if (enable) {
        // Both targets are written before the next solve. If the foot moves,
        // its child controller will already inherit that translation.
        const goal = point(chain.target);
        if (control.parentBone === bones[id]) goal.subtractInPlace(rootShift);
        const local = Vector3.TransformCoordinates(goal, inverseParent(control));
        const position = local.subtract(control.linkedBone.position).add(edit.position);
        next.set(controller, { ...edit, position, ik: true });
      } else {
        for (const { target } of chain.links) {
          const bone = bones[target]!;
          const local = bone.getWorldMatrixToRef(Matrix.Identity()).multiply(inverseParent(bone));
          const solved = Quaternion.Identity();
          local.decompose(undefined, solved);
          // Strip the current track rotation so playback can continue.
          const prior = offset(target);
          const base = bone.linkedBone.rotationQuaternion.multiply(prior.rotation.conjugate());
          next.set(target, {
            ...prior,
            ...offsetRotation(base.conjugate().multiply(solved).normalize()),
          });
        }
        next.set(controller, { ...edit, ik: false });
      }
    }
    replace(next);
  }

  return {
    joints,
    hasMorph: (name: string) => model.morph.getMorphIndices(name) !== undefined,
    point,
    offset,
    position,
    isLimited: (id: number) => limited.has(id),
    setAxis,
    switchIk,
    ikEnabled,
    move(id: number, worldDelta: Vector3, start: Vector3, gesture: symbol) {
      const base = offset(id).arm ? arms.get(id)!.upper : id;
      const delta = Vector3.TransformNormal(worldDelta, inverseParent(bones[base]!));
      moveTo(id, start.add(delta), gesture);
    },
    get canUndo() {
      return history.length > 0;
    },
    get changed() {
      return edits.size > 0;
    },
    undo() {
      const previous = history.pop();
      if (!previous) return;
      group = undefined;
      edits = previous;
      refresh();
    },
    clear() {
      if (edits.size) replace(new Map());
    },
    snapshot() {
      return edits;
    },
    restore(saved: Pose) {
      replace(saved);
    },
    setMotion(motion?: MmdAnimation) {
      const next = bind(motion);
      runtime.pauseAnimation();
      model.setRuntimeAnimation(null);
      model.destroyRuntimeAnimation(handle);
      handle = next;
      model.ikSolverStates.fill(1);
      model.rigidBodyStates.fill(1);
      model.morph.resetMorphWeights();
      for (const mesh of model.mesh.metadata.meshes) mesh.visibility = 1;
      model.setRuntimeAnimation(next);
      void runtime.seekAnimation(0, true);
      runtime.initializeMmdModelPhysics(model);
    },
    get playing() {
      return runtime.isAnimationPlaying;
    },
    get frame() {
      return runtime.currentFrameTime;
    },
    get duration() {
      return runtime.animationFrameTimeDuration;
    },
    pausePlayback() {
      runtime.pauseAnimation();
    },
    setSpeed(speed: number) {
      runtime.timeScale = speed;
    },
    seek(frame: number) {
      runtime.pauseAnimation();
      return runtime.seekAnimation(frame, true);
    },
    async togglePlayback() {
      if (runtime.isAnimationPlaying) return runtime.pauseAnimation();
      if (runtime.currentFrameTime >= runtime.animationFrameTimeDuration)
        await runtime.seekAnimation(0, true);
      await runtime.playAnimation();
    },
  };
}
export type PoseLayer = ReturnType<typeof createPoseLayer>;
