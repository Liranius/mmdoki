import { onMounted, onScopeDispose, watch, type Ref } from 'vue';

// History stores only the number of dismissible layers. Model data and
// workspace choices stay in the live scene, including when Back is pressed.
export function useBackNavigation(sceneDepth: Readonly<Ref<number>>, back: () => void) {
  const dialogs = new Set<HTMLDialogElement>();
  const position = () => (history.state as { mmdokiDepth?: number } | null)?.mmdokiDepth ?? 0;
  let rewinding = false;

  function sync() {
    if (rewinding) return;
    const depth = sceneDepth.value + dialogs.size;
    const current = position();
    if (depth < current) {
      // Buttons, Esc and native dialog cancellation already changed the UI.
      // Wait for traversal before applying any further changes to the stack.
      rewinding = true;
      history.go(depth - current);
    } else {
      for (let i = current + 1; i <= depth; i++) history.pushState({ mmdokiDepth: i }, '');
    }
  }

  function onPop() {
    if (!rewinding) {
      const count = sceneDepth.value + dialogs.size - position();
      const stack = Array.from(dialogs);
      for (let i = 0; i < count; i++) {
        const dialog = stack.pop();
        if (!dialog) back();
        else if (typeof dialog.requestClose === 'function') dialog.requestClose();
        else if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close();
      }
    }
    rewinding = false;
    // Let dialog close handlers and the open-attribute observer run first.
    queueMicrotask(sync);
  }

  function onKey(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.repeat || event.defaultPrevented) return;
    if (sceneDepth.value && !dialogs.size) back();
  }

  // Native dialogs can close via a form, Esc or Android Back. Track opening
  // order because the confirmation dialog precedes its parent in the DOM.
  const observer = new MutationObserver((changes) => {
    for (const { target } of changes) {
      if (!(target instanceof HTMLDialogElement)) continue;
      if (target.open) dialogs.add(target);
      else dialogs.delete(target);
    }
    sync();
  });
  watch(sceneDepth, sync, { flush: 'post' });
  onMounted(() => {
    observer.observe(document.body, { subtree: true, attributeFilter: ['open'] });
    window.addEventListener('keydown', onKey);
    window.addEventListener('popstate', onPop);
    sync();
  });
  onScopeDispose(() => {
    observer.disconnect();
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('popstate', onPop);
  });
}
