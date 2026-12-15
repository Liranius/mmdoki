import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { MmdModelMetadata } from 'babylon-mmd/esm/Loader/mmdModelMetadata';
import { PmxObject } from 'babylon-mmd/esm/Loader/Parser/pmxObject';
import type { IMmdRuntimeBone } from 'babylon-mmd/esm/Runtime/IMmdRuntimeBone';

export interface Arm {
  upper: number;
  elbow: number;
  wrist: number;
  upperTwist?: number;
  lowerTwist?: number;
}

export interface ArmTarget {
  // Shoulder-relative, expressed in the upper arm parent's coordinate system.
  origin: Vector3;
  axis: Vector3;
  pole: Vector3;
  delta: Vector3;
}

type Bones = readonly IMmdRuntimeBone[];
const epsilon = 1e-7;

// Only bind an unambiguous MMD arm. A twist joint can sit between the
// controlled joints; auxiliary branches must never be pulled into the chain.
export function findArms(
  metadata: MmdModelMetadata['bones'],
  bodies: MmdModelMetadata['rigidBodies'],
) {
  const arms = new Map<number, Arm>();
  const reserved = new Set<number>();
  for (const body of bodies) {
    if (body.physicsMode !== PmxObject.RigidBody.PhysicsMode.FollowBone)
      reserved.add(body.boneIndex);
  }
  for (const [id, bone] of metadata.entries()) {
    if (bone.ik) {
      reserved.add(id);
      reserved.add(bone.ik.target);
      for (const link of bone.ik.links) reserved.add(link.target);
    }
    if (bone.appendTransform || bone.flag & PmxObject.Bone.Flag.TransformAfterPhysics)
      reserved.add(id);
  }

  for (const side of ['左', '右']) {
    const unique = (...names: string[]) => {
      const ids = metadata.flatMap((bone, i) => (names.includes(bone.name) ? [i] : []));
      return ids.length === 1 ? ids[0] : undefined;
    };
    const upper = unique(side + '腕');
    const elbow = unique(side + 'ひじ', side + '肘');
    const wrist = unique(side + '手首');
    if (upper === undefined || elbow === undefined || wrist === undefined) continue;
    if (
      [upper, elbow, wrist].some(
        (i) => reserved.has(i) || !(metadata[i]!.flag & PmxObject.Bone.Flag.IsRotatable),
      )
    )
      continue;
    if (metadata[upper]!.axisLimit || metadata[elbow]!.axisLimit) continue;

    const twist = (child: number, parent: number, name: string) => {
      const id = metadata[child]!.parentBoneIndex;
      if (id === parent) return undefined;
      const bone = metadata[id];
      if (
        !bone ||
        reserved.has(id) ||
        bone.parentBoneIndex !== parent ||
        (bone.name !== side + name + '捩' && bone.name !== side + name + '捻')
      )
        return null;
      return id;
    };
    const upperTwist = twist(elbow, upper, '腕');
    const lowerTwist = twist(wrist, elbow, '手');
    if (upperTwist === null || lowerTwist === null) continue;
    arms.set(wrist, { upper, elbow, wrist, upperTwist, lowerTwist });
  }
  return arms;
}

// Fold an optional twist's offset and rotation into the effective link.
// The twist itself is owned by the PMX/VMD, not the arm solver.
function segment(bones: Bones, tip: number, twist?: number) {
  const link = bones[tip]!.linkedBone.position;
  if (twist === undefined) return link.clone();
  const joint = bones[twist]!.linkedBone;
  return joint.position.add(link.applyRotationQuaternion(joint.rotationQuaternion));
}

function between(from: Vector3, to: Vector3) {
  return Quaternion.FromUnitVectorsToRef(
    from.normalizeToNew(),
    to.normalizeToNew(),
    Quaternion.Identity(),
    1e-10,
  );
}

function elbowParent(bones: Bones, arm: Arm, upper: Quaternion) {
  return arm.upperTwist === undefined
    ? upper
    : upper.multiply(bones[arm.upperTwist]!.linkedBone.rotationQuaternion);
}

export function captureArm(bones: Bones, arm: Arm): ArmTarget | undefined {
  const upper = bones[arm.upper]!.linkedBone.rotationQuaternion;
  const lower = elbowParent(bones, arm, upper).multiply(
    bones[arm.elbow]!.linkedBone.rotationQuaternion,
  );
  const first = segment(bones, arm.elbow, arm.upperTwist).applyRotationQuaternion(upper);
  const second = segment(bones, arm.wrist, arm.lowerTwist).applyRotationQuaternion(lower);
  if (Math.min(first.length(), second.length()) < epsilon) return;
  const origin = first.add(second);
  // At full flexion equal-length links can put the wrist exactly on the
  // shoulder. Choose an axis perpendicular to the existing elbow then.
  const axis =
    origin.length() < epsilon
      ? Vector3.Cross(
          first,
          Math.abs(first.z) < 0.95 * first.length() ? Vector3.Forward() : Vector3.Up(),
        ).normalize()
      : origin.normalizeToNew();
  // Preserve the current bend. A perfectly straight arm has no bend plane.
  const perpendicular = (v: Vector3) => v.subtract(axis.scale(Vector3.Dot(v, axis)));
  let pole = perpendicular(first);
  if (pole.length() < epsilon)
    pole = perpendicular(Math.abs(axis.z) < 0.95 ? Vector3.Forward() : Vector3.Up());
  return { origin, axis, pole: pole.normalize(), delta: Vector3.Zero() };
}

export function solveArm(bones: Bones, arm: Arm, target: ArmTarget) {
  const first = segment(bones, arm.elbow, arm.upperTwist);
  const second = segment(bones, arm.wrist, arm.lowerTwist);
  const a = first.length(),
    b = second.length();
  if (Math.min(a, b) < epsilon) return;
  const goal = target.origin.add(target.delta);
  const distance = goal.length();
  const reach = Math.max(Math.abs(a - b), Math.min(a + b, distance));
  const initial = target.axis;
  const axis = distance < epsilon ? initial : goal.normalizeToNew();
  // Transport the original pole with the goal instead of reusing last frame's
  // elbow. This also keeps the bend stable when returning from full extension.
  const pole = target.pole.applyRotationQuaternion(between(initial, axis));
  const along = reach < epsilon ? 0 : (a * a - b * b + reach * reach) / (2 * reach);
  const elbow = axis.scale(along).add(pole.scale(Math.sqrt(Math.max(0, a * a - along * along))));
  const forearm = axis.scale(reach).subtract(elbow);

  const u = bones[arm.upper]!.linkedBone.rotationQuaternion;
  const e = bones[arm.elbow]!.linkedBone.rotationQuaternion;
  const upper = between(first.applyRotationQuaternion(u), elbow).multiply(u).normalize();
  const local = forearm.applyRotationQuaternion(elbowParent(bones, arm, upper).conjugate());
  const lower = between(second.applyRotationQuaternion(e), local).multiply(e).normalize();
  return { upper, lower, limited: Math.abs(distance - reach) > epsilon };
}
