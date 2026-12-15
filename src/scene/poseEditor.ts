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

  function project(
    id: number,
    viewport = new Viewport(0, 0, canvas.clientWidth, canvas.clientHeight),
  ) {
    return Vector3.Project(pose.point(id), identity, scene.getTransformMatrix(), viewport);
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
    // Resolve only a short, single-pointer tap. Camera drags and pinches
    // remain attached to the canvas throughout editing.
    listenForPick(select: (id: number, time: number) => void, signal: AbortSignal) {
      let start: PointerEvent | undefined;
      const moved = (event: PointerEvent) =>
        !start ||
        start.pointerId !== event.pointerId ||
        Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 8;
      canvas.addEventListener(
        'pointerdown',
        (event) => {
          start = event.isPrimary && event.button === 0 ? event : undefined;
        },
        { signal },
      );
      canvas.addEventListener(
        'pointermove',
        (event) => {
          if (moved(event)) start = undefined;
        },
        { signal },
      );
      canvas.addEventListener(
        'pointercancel',
        () => {
          start = undefined;
        },
        { signal },
      );
      canvas.addEventListener(
        'pointerup',
        (event) => {
          const tap = start && !moved(event) && event.timeStamp - start.timeStamp <= 400;
          start = undefined;
          if (!tap) return;
          const rect = canvas.getBoundingClientRect();
          const viewport = new Viewport(rect.left, rect.top, rect.width, rect.height);
          let closest: number | undefined;
          let distance = 22;
          let depth = Infinity;
          for (const joint of pose.joints) {
            if (!joint.visible) continue;
            const { x, y, z } = project(joint.id, viewport);
            if (
              z <= 0 ||
              z >= 1 ||
              x < rect.left ||
              x > rect.right ||
              y < rect.top ||
              y > rect.bottom
            )
              continue;
            const d = Math.hypot(event.clientX - x, event.clientY - y);
            if (d < distance || (d === distance && z < depth)) {
              closest = joint.id;
              distance = d;
              depth = z;
            }
          }
          if (closest !== undefined) select(closest, event.timeStamp);
        },
        { signal },
      );
    },
    observePlayback(update: () => void) {
      const observer = scene.onAfterRenderObservable.add(update);
      return () => observer.remove();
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
