<script setup lang="ts">
import { useTemplateRef } from 'vue';

import AppIcon from './AppIcon.vue';
defineProps<{ title: string }>();
const folded = defineModel<boolean>({ required: true });
const trigger = useTemplateRef('trigger');
let start: number | undefined;

function begin(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return;
  start = event.clientY;
  trigger.value?.setPointerCapture(event.pointerId);
}
function end(event: PointerEvent) {
  if (start === undefined || !event.isPrimary) return;
  const dy = event.clientY - start;
  start = undefined;
  if (Math.abs(dy) > 24) folded.value = dy > 0;
  else folded.value = !folded.value;
}
defineExpose({ focus: () => trigger.value?.focus() });
</script>
<template>
  <aside :aria-label="title" :class="{ folded }">
    <button
      ref="trigger"
      class="panel-handle"
      :aria-expanded="!folded"
      aria-controls="tools"
      :aria-label="folded ? '展开面板' : '收起面板'"
      @pointerdown="begin"
      @pointerup="end"
      @pointercancel="start = undefined"
      @click="if ($event.detail === 0) folded = !folded;"
    >
      {{ title }}<AppIcon name="down" />
    </button>
    <div v-show="!folded" id="tools">
      <slot />
    </div>
  </aside>
</template>
