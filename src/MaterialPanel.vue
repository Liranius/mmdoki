<script setup lang="ts">
import { computed, nextTick, watch, reactive, ref, useTemplateRef } from 'vue';

import type { ModelInfo } from './scene/pmx';

const props = defineProps<{ active: boolean; materials: ModelInfo['materials'] }>();
const emit = defineEmits<{ close: [] }>();
const done = useTemplateRef('done');
const filter = useTemplateRef('filter');
const query = ref('');
const hiddenOnly = ref(false);
const rows = reactive(props.materials.map((slot, index) => ({ slot, index })));
const hiddenCount = computed(() => rows.filter(({ slot }) => slot.hidden).length);
const matches = computed(() => {
  const term = query.value.trim().toLowerCase();
  return rows.filter(
    ({ slot }) => (!hiddenOnly.value || slot.hidden) && slot.name.toLowerCase().includes(term),
  );
});

function restoreAll() {
  for (const { slot } of rows) {
    if (slot.hidden) slot.hidden = false;
  }
  hiddenOnly.value = false;
  done.value?.focus();
}

watch(
  () => props.active,
  (active) => {
    if (active)
      void nextTick(() => {
        if (props.active) done.value?.focus({ preventScroll: true });
      });
  },
  { flush: 'post' },
);
</script>

<template>
  <section
    v-show="active"
    class="editor-panel material-panel"
    aria-label="材质管理"
    @keydown.esc.stop="emit('close')"
  >
    <div class="editor-row">
      <h2>材质 · {{ rows.length }}</h2>
      <button :disabled="!hiddenCount" @click="restoreAll">全部恢复</button>
      <button ref="done" class="finish" @click="emit('close')">完成</button>
    </div>
    <div class="editor-row">
      <input v-model="query" type="search" aria-label="搜索材质" placeholder="搜索材质或配件" />
      <button
        ref="filter"
        class="mode"
        :aria-pressed="hiddenOnly"
        @click="hiddenOnly = !hiddenOnly"
      >
        已隐藏 {{ hiddenCount }}
      </button>
    </div>
    <ul v-if="matches.length" aria-label="材质列表">
      <li v-for="{ slot, index } in matches" :key="index">
        <button
          :class="{ hidden: slot.hidden }"
          :aria-label="(slot.hidden ? '恢复' : '隐藏') + ' ' + (index + 1) + ' ' + slot.name"
          @click="
            slot.hidden = !slot.hidden;
            if (hiddenOnly) filter?.focus();
          "
        >
          <span class="number">{{ index + 1 }}</span>
          <span class="name" :title="slot.name">{{ slot.name }}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              v-if="slot.hidden"
              d="m3 3 18 18M9.5 5.5Q17 4 22 12q-1 2-3 4M5.5 7.5Q3 9.5 2 12q6 9 14 6M10 10a3 3 0 0 0 4 4"
            />
            <template v-else>
              <path d="M2 12q10-14 20 0-10 14-20 0Z" />
              <circle cx="12" cy="12" r="3" />
            </template>
          </svg>
          {{ slot.hidden ? '恢复' : '隐藏' }}
        </button>
      </li>
    </ul>
    <p v-else role="status">
      {{ hiddenOnly && !hiddenCount ? '没有已隐藏的材质' : '未找到匹配的材质' }}
    </p>
    <p>恢复后，材质按当前动作帧显示</p>
  </section>
</template>

<style scoped>
.material-panel {
  grid-template-rows: auto auto minmax(0, 1fr) auto;
}

.material-panel input {
  padding: 0 12px;
  border-radius: 14px;
  border: 1px solid var(--line);
}

.material-panel .mode[aria-pressed='true'] {
  background: #6038cc;
  color: white;
}

ul {
  align-self: stretch;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  list-style: none;
  padding: 5px;
  margin: 0;
}

li button {
  width: 100%;
  gap: 8px;
  padding-inline: 8px;
  color: var(--accent);
}

li + li {
  border-top: 1px solid var(--line);
}

.number {
  font-size: 12px;
  min-width: 2ch;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
}

.name {
  flex: 1;
  color: var(--ink);
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hidden {
  background: var(--wash);
}

.hidden .name {
  color: var(--muted);
}

p {
  font-size: 12px;
  font-weight: 500;
  text-align: center;
  color: var(--muted);
}
</style>
