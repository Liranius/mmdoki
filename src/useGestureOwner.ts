import { onScopeDispose, type Ref } from 'vue';

// A second finger may join a camera pinch, but must not start an unrelated edit.
export function useGestureOwner(canvas: Ref<HTMLCanvasElement | null>) {
  const pointers = new Set<number>();
  let camera = false;
  const finish = (event: PointerEvent) => pointers.delete(event.pointerId);
  const clear = () => pointers.clear();
  const events = new AbortController();
  const options = { capture: true, signal: events.signal };
  window.addEventListener('pointerup', finish, options);
  window.addEventListener('pointercancel', finish, options);
  window.addEventListener('blur', clear, options);
  onScopeDispose(() => events.abort());

  return (event: PointerEvent) => {
    if (event.pointerType !== 'touch') return;
    const onCanvas = event.target === canvas.value;
    if (!pointers.size) camera = onCanvas;
    pointers.add(event.pointerId);
    if (camera !== onCanvas) {
      event.stopPropagation();
      event.preventDefault();
    }
  };
}
