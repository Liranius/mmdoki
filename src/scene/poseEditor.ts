import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Viewport } from '@babylonjs/core/Maths/math.viewport';
import type { Scene } from '@babylonjs/core/scene';
import { VmdLoader } from 'babylon-mmd/esm/Loader/vmdLoader';

import type { Pose, PoseLayer } from './pose';

export interface SavedPose {
  modelKey: string | symbol;
  edits: Pose;
}

export function createPoseEditor(
  scene: Scene,
  pose: PoseLayer,
  modelKey: SavedPose['modelKey'],
  span: number,
) {
  const canvas = scene.getEngine().getRenderingCanvas()!;
  const identity = Matrix.Identity();
  let motionName = '';

  function project(id: number) {
    return Vector3.Project(
      pose.point(id),
      identity,
      scene.getTransformMatrix(),
      new Viewport(0, 0, canvas.clientWidth, canvas.clientHeight),
    );
  }

  return {
    pose,
    modelKey,
    span,
    get motionName() {
      return motionName;
    },
    async loadMotion(file: File, signal: AbortSignal) {
      const bytes = await file.arrayBuffer();
      signal.throwIfAborted();
      const loader = new VmdLoader(scene);
      const motion = await loader.loadFromBufferAsync(file.name, bytes);
      signal.throwIfAborted();
      const names = new Set(pose.joints.map((joint) => joint.name));
      if (
        ![...motion.boneTracks, ...motion.movableBoneTracks].some((track) =>
          names.has(track.name),
        ) &&
        !motion.morphTracks.some((track) => pose.hasMorph(track.name))
      ) {
        throw new Error('No matching bones or morphs');
      }
      pose.setMotion(motion);
      motionName = file.name;
    },
    removeMotion() {
      pose.setMotion();
      motionName = '';
    },
    follow(selected: () => number, render: (x: number, y: number, visible: boolean) => void) {
      const observer = scene.onAfterRenderObservable.add(() => {
        const { x, y, z } = project(selected());
        render(
          x,
          y,
          z > 0 && z < 1 && x >= 0 && x <= canvas.clientWidth && y >= 0 && y <= canvas.clientHeight,
        );
      });
      return () => observer.remove();
    },
    // Keep the depth and camera fixed for the duration of a screen-space drag.
    startMove(id: number, gesture: symbol) {
      const { x, y, z } = project(id);
      const { clientWidth, clientHeight } = canvas;
      const view = scene.getViewMatrix().clone(),
        projection = scene.getProjectionMatrix().clone();
      const unproject = (dx: number, dy: number) =>
        Vector3.Unproject(
          new Vector3(x + dx, y + dy, z),
          clientWidth,
          clientHeight,
          identity,
          view,
          projection,
        );
      const start = unproject(0, 0);
      const position = pose.position(id);
      return (dx: number, dy: number) =>
        pose.move(id, unproject(dx, dy).subtract(start), position, gesture);
    },
  };
}
export type PoseEditor = ReturnType<typeof createPoseEditor>;
