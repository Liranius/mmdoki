import { onScopeDispose, type Ref } from 'vue';

// A second finger may join a camera pinch, but must not start an unrelated edit.
export function useGestureOwner(canvas: Ref<HTMLCanvasElement | null>) {
  const pointers = new Set<number>();
  let camera = false;
  const finish = (event: PointerEvent) => pointers.delete(event.pointerId);
  const clear = () => {
    pointers.clear();
    camera = false;
  };
  const events = new AbortController();
  const options = { capture: true, signal: events.signal };
  window.addEventListener('pointerup', finish, options);
  window.addEventListener('pointercancel', finish, options);
  window.addEventListener('blur', clear, options);
  onScopeDispose(() => events.abort());

  function pointerDown(event: PointerEvent) {
    if (event.pointerType !== 'touch') return;
    const onCanvas = event.target === canvas.value;
    const first = !pointers.size && event.isPrimary;
    if (first) camera = onCanvas;
    pointers.add(event.pointerId);
    if (!first && !(camera && onCanvas)) {
      event.stopPropagation();
      event.preventDefault();
    }
  }

  // Native range inputs also react to touch events after a cancelled pointerdown.
  function touchStart(event: TouchEvent) {
    if (event.touches.length > 1 && !(camera && event.target === canvas.value) && event.cancelable)
      event.preventDefault();
  }

  return { pointerDown, touchStart };
}
