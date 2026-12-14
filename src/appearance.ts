import { computed, onScopeDispose, ref, watch } from 'vue';

export const themes = { system: '跟随系统', light: '浅色', dark: '深色' };
type Theme = keyof typeof themes;

export function useAppearance() {
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const dark = ref(system.matches);
  const sync = () => {
    dark.value = system.matches;
  };
  system.addEventListener('change', sync);
  onScopeDispose(() => system.removeEventListener('change', sync));

  const theme = ref<Theme>('system');
  const reduced = ref(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  try {
    const preference = localStorage.getItem('mmdoki.theme');
    if (preference === 'dark' || preference === 'light') theme.value = preference;
    const motion = localStorage.getItem('mmdoki.reduced');
    if (motion !== null) reduced.value = motion === 'true';
  } catch {
    /* Storage may be disabled. Keep preferences in this page. */
  }
  watch([theme, reduced], () => {
    try {
      localStorage.setItem('mmdoki.theme', theme.value);
      localStorage.setItem('mmdoki.reduced', String(reduced.value));
    } catch {
      /* In-memory settings still apply. */
    }
  });

  const isDark = computed(() => (theme.value === 'system' ? dark.value : theme.value === 'dark'));
  return { theme, reduced, isDark };
}
