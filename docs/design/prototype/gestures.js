/* global window */
// Capture at the original target. A second finger can only join a camera gesture.
window.bindGestures = function (root, begin) {
  const points = new Map();
  let active;
  let suppressClick;
  function finish(cancelled) {
    const gesture = active;
    active = null;
    for (const [id, point] of points) {
      if (point.node.hasPointerCapture(id)) point.node.releasePointerCapture(id);
    }
    points.clear();
    if (!gesture) return;
    if (gesture.moved || cancelled) suppressClick = gesture.node;
    gesture.handler.end?.(cancelled, gesture.moved);
  }

  root.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0) return;
      const { target, pointerId: id, clientX: x, clientY: y } = event;
      const node = target.closest('[data-gesture]');
      if (active) {
        if (active.kind !== 'camera' || active.node !== node || points.size >= 2) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        const first = points.values().next().value;
        active.distance = Math.max(1, Math.hypot(first.x - x, first.y - y));
        active.moved = true;
        active.handler.pinchStart?.();
      } else {
        suppressClick = null;
        if (!event.isPrimary || !node || node.matches(':disabled')) return;
        const kind = node.dataset.gesture;
        const handler = begin(kind, node, event);
        if (!handler) return;
        active = { node, kind, x, y, handler, moved: false };
      }
      points.set(id, { node, x, y });
      node.setPointerCapture(id);
    },
    true,
  );

  root.addEventListener('pointermove', (event) => {
    const point = points.get(event.pointerId);
    if (!point) return;
    point.x = event.clientX;
    point.y = event.clientY;
    if (points.size === 2) {
      const [a, b] = points.values();
      active.handler.pinch(Math.hypot(a.x - b.x, a.y - b.y) / active.distance);
      return;
    }
    const dx = point.x - active.x,
      dy = point.y - active.y;
    if (Math.hypot(dx, dy) >= 5) active.moved = true;
    if (active.moved) active.handler.move?.(dx, dy, event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    root.addEventListener(type, (event) => {
      if (points.has(event.pointerId)) finish(type !== 'pointerup');
    });
  }
  root.addEventListener(
    'click',
    (event) => {
      if (event.detail && (active || suppressClick?.contains(event.target))) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true,
  );
  window.addEventListener('blur', () => finish(true));
  return () => finish(true);
};
