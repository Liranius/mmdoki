<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef } from 'vue';

import AppIcon from './AppIcon.vue';
import type { PoseEditor } from './scene/poseEditor';

const { editor, active, compact } = defineProps<{
  editor: PoseEditor;
  active: boolean;
  compact: boolean;
}>();
const { pose } = editor;
const picker = useTemplateRef('picker');
const motionName = ref(editor.motionName);
const playing = ref(false);
const frame = ref(0);
const duration = ref(0);
const transport = computed(() =>
  playing.value ? '暂停' : frame.value >= duration.value ? '重播' : '播放',
);
const speed = ref(1);
const busy = ref(false);
const error = ref('');
const selection = new AbortController();

const detach = editor.observePlayback(() => {
  if (!motionName.value) return;
  playing.value = pose.playing;
  frame.value = Math.round(pose.frame);
});
onBeforeUnmount(() => {
  selection.abort();
  detach();
});

function resetTimeline() {
  motionName.value = editor.motionName;
  duration.value = pose.duration;
  frame.value = 0;
  speed.value = 1;
  pose.setSpeed(1);
  playing.value = false;
  error.value = '';
}

async function loadMotion(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || busy.value) return;
  busy.value = true;
  error.value = '';
  try {
    await editor.loadMotion(file, selection.signal);
    resetTimeline();
  } catch {
    if (!selection.signal.aborted) error.value = '未载入动作，请选择与模型骨骼或变形匹配的 VMD。';
  } finally {
    busy.value = false;
  }
}

function removeMotion() {
  editor.removeMotion();
  resetTimeline();
}

function time(value: number) {
  const seconds = Math.floor(value / 30);
  return [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':');
}
</script>
<template>
  <Teleport to="#playback">
    <button
      v-if="compact && motionName"
      class="round"
      :aria-label="transport"
      :disabled="!duration"
      @click="pose.togglePlayback()"
    >
      <AppIcon :name="playing ? 'pause' : transport === '重播' ? 'refresh' : 'play'" />{{
        time(frame)
      }}
    </button>
  </Teleport>
  <section v-show="active" class="editor-panel motion" aria-label="动作播放">
    <input
      ref="picker"
      type="file"
      hidden
      accept=".vmd"
      aria-label="VMD 动作"
      @change="loadMotion"
    />
    <template v-if="motionName">
      <div class="editor-row">
        <strong class="clip" :title="motionName">{{ motionName }}</strong>
        <button :disabled="busy" @click="picker?.click()">
          {{ busy ? '载入中…' : '更换 VMD' }}
        </button>
        <button :disabled="busy" @click="removeMotion">卸载动作</button>
      </div>
      <div class="editor-row">
        <span>{{ time(frame) }}</span>
        <input
          type="range"
          aria-label="动作帧"
          :title="motionName"
          min="0"
          :max="duration"
          :value="frame"
          @pointerdown="pose.pausePlayback()"
          @input="pose.seek(($event.target as HTMLInputElement).valueAsNumber)"
        />
        <span>{{ time(duration) }}</span>
      </div>
      <div class="editor-row transport">
        <span>{{ frame }} 帧</span>
        <button aria-label="回到开头" @click="pose.seek(0)"><AppIcon name="start" /></button>
        <button
          class="action"
          :aria-label="transport"
          :disabled="!duration"
          @click="pose.togglePlayback()"
        >
          <AppIcon :name="playing ? 'pause' : transport === '重播' ? 'refresh' : 'play'" />
        </button>
        <select v-model="speed" aria-label="播放速度" @change="pose.setSpeed(speed)">
          <option v-for="rate in [0.5, 0.75, 1, 1.25, 1.5, 2]" :key="rate" :value="rate">
            {{ rate }}×
          </option>
        </select>
      </div>
    </template>
    <template v-else>
      <p>选择与当前模型匹配的 VMD 文件</p>
      <button class="action" :disabled="busy" @click="picker?.click()">
        <AppIcon name="folder" />{{ busy ? '载入中…' : '载入 VMD' }}
      </button>
    </template>
    <p v-if="error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
.motion {
  font-variant-numeric: tabular-nums;
}

.motion p {
  text-align: center;
}

.transport {
  justify-content: center;
}

.transport span {
  min-width: 5em;
}

.transport select {
  flex: none;
}
</style>
