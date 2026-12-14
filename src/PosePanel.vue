<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef } from 'vue';

import type { Axis, Channel } from './scene/pose';
import type { PoseEditor, SavedPose } from './scene/poseEditor';

const { editor } = defineProps<{ editor: PoseEditor }>();
const emit = defineEmits<{ close: []; edit: [time: number] }>();
const saved = defineModel<SavedPose | undefined>({ required: true });
const { pose } = editor;
const groups = [
  { name: '主要关节', joints: pose.joints.filter((j) => j.visible) },
  { name: '其他骨骼', joints: pose.joints.filter((j) => !j.visible) },
].filter((group) => group.joints.length);
const joint = shallowRef(groups[0]!.joints[0]!);
const axis = ref<Axis>('z');
const channel = ref<Channel>('rotation');
const axes: Axis[] = ['x', 'y', 'z'];
const moving = computed(() => channel.value === 'position');
const range = computed(() => (moving.value ? editor.span / 2 : 180));
const step = computed(() => (moving.value ? 0.01 : 1));
const offset = shallowRef(pose.offset(joint.value.id));
const value = computed(() =>
  Number(
    (moving.value ? (offset.value.arm?.delta ?? offset.value.position) : offset.value.angles)[
      axis.value
    ].toFixed(2),
  ),
);
const ik = ref(false);
const wristTarget = computed(() => !!offset.value.arm);
const driven = computed(() => joint.value.arm && ik.value && !wristTarget.value);
const limited = ref(false);
const canUndo = ref(false);
const changed = ref(false);
const message = ref('');
const error = ref('');
const motionName = ref(editor.motionName);
const playing = ref(pose.playing);
const frame = ref(0);
const busy = ref(false);
const marker = useTemplateRef('marker');
const selector = useTemplateRef('selector');
const picker = useTemplateRef('picker');
const selection = new AbortController();
let detach: (() => void) | undefined;
let sliderGesture: symbol | undefined;
let drag: { pointer: number; move: (event: PointerEvent) => void } | undefined;
let nextMove: PointerEvent | undefined;
let request: number | undefined;

function flushMove() {
  request = undefined;
  if (nextMove) drag?.move(nextMove);
  nextMove = undefined;
}

function queueMove(event: PointerEvent) {
  if (drag?.pointer !== event.pointerId) return;
  nextMove = event;
  request ??= requestAnimationFrame(flushMove);
}

function finishDrag(event: PointerEvent) {
  if (drag?.pointer !== event.pointerId) return;
  if (request !== undefined) cancelAnimationFrame(request);
  flushMove();
  drag = undefined;
}

function sync() {
  const { id, controller } = joint.value;
  offset.value = pose.offset(id);
  ik.value = controller !== undefined && pose.ikEnabled(controller);
  limited.value = pose.isLimited(id);
  if (moving.value && !joint.value.move && !wristTarget.value) channel.value = 'rotation';
  canUndo.value = pose.canUndo;
  changed.value = pose.changed;
  message.value = '';
}

function selectJoint(id: number) {
  joint.value = pose.joints.find((j) => j.id === id)!;
  const { move, rotate, ik } = joint.value;
  channel.value = pose.offset(id).arm || (move && (ik || !rotate)) ? 'position' : 'rotation';
  axis.value = channel.value === 'rotation' ? 'z' : 'x';
  sync();
}

onMounted(() => {
  selectJoint(joint.value.id);
  selector.value?.focus({ preventScroll: true });
  editor.listenForPick((id, time) => {
    if (drag) return;
    selectJoint(id);
    message.value = '已选中 ' + (joint.value.name || '#' + id);
    emit('edit', time);
  }, selection.signal);
  detach = editor.follow(
    () => joint.value.id,
    (x, y, visible) => {
      const handle = marker.value;
      if (!handle) return;
      handle.hidden = !visible && !drag;
      handle.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)';
      playing.value = pose.playing;
      frame.value = Math.round(pose.frame);
      const controller = joint.value.controller;
      if (controller !== undefined) ik.value = pose.ikEnabled(controller);
      limited.value = pose.isLimited(joint.value.id);
    },
  );
});

onBeforeUnmount(() => {
  if (request !== undefined) cancelAnimationFrame(request);
  selection.abort();
  detach?.();
});

function setValue(input: number, gesture?: symbol) {
  if (driven.value || !Number.isFinite(input)) return;
  const limit = range.value;
  pose.setAxis(
    joint.value.id,
    channel.value,
    axis.value,
    Math.max(-limit, Math.min(limit, input)),
    gesture,
  );
  sync();
}

function changeNumber(event: Event) {
  const input = event.target as HTMLInputElement;
  setValue(input.valueAsNumber);
  input.value = String(value.value);
}

function startDrag(event: PointerEvent) {
  if (driven.value || drag || event.button !== 0) return;
  const gesture = Symbol();
  const begin = value.value;
  const move = moving.value ? editor.startMove(joint.value.id, gesture) : undefined;
  marker.value?.setPointerCapture(event.pointerId);
  drag = {
    pointer: event.pointerId,
    move(current) {
      const dx = current.clientX - event.clientX;
      if (move) {
        move(dx, current.clientY - event.clientY);
        sync();
      } else setValue(begin + dx, gesture);
      emit('edit', current.timeStamp);
    },
  };
}

function toggleIk() {
  const controller = joint.value.controller;
  if (controller === undefined) return;
  pose.switchIk(controller);
  if (joint.value.arm) {
    if (pose.ikEnabled(controller)) selectJoint(controller);
    else selectJoint(joint.value.id);
    return;
  }
  sync();
  if (!ik.value && joint.value.ik) message.value = '已切换为 FK，选择链中的关节调整旋转';
  if (ik.value && !joint.value.ik) message.value = '已切换为 IK，选择对应的 IK 控制器移动目标';
}

function save() {
  saved.value = { modelKey: editor.modelKey, edits: pose.snapshot() };
  message.value = '已暂存调整，刷新后清除';
}
function restore() {
  if (!saved.value || saved.value.modelKey !== editor.modelKey) return;
  pose.restore(saved.value.edits);
  sync();
  message.value = '已恢复暂存的调整';
}

async function loadMotion(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  busy.value = true;
  error.value = '';
  try {
    await editor.loadMotion(file, selection.signal);
    motionName.value = editor.motionName;
    sync();
  } catch {
    if (!selection.signal.aborted) error.value = '未载入动作，请选择与模型骨骼或变形匹配的 VMD。';
  } finally {
    busy.value = false;
  }
}

function removeMotion() {
  editor.removeMotion();
  motionName.value = '';
  error.value = '';
  sync();
}
</script>

<template>
  <div
    ref="marker"
    class="joint-marker"
    :class="{ moving }"
    aria-label="关节手柄"
    role="slider"
    :aria-disabled="driven"
    tabindex="0"
    :aria-valuemin="-range"
    :aria-valuemax="range"
    :aria-valuenow="value"
    :aria-valuetext="axis.toUpperCase() + ' ' + value + (moving ? '' : '°')"
    hidden
    @pointerdown="startDrag"
    @pointermove="queueMove"
    @lostpointercapture="finishDrag"
    @keydown.esc.stop="emit('close')"
    @keydown.left.down.prevent="setValue(value - step)"
    @keydown.right.up.prevent="setValue(value + step)"
    @keydown.home.prevent="setValue(-range)"
    @keydown.end.prevent="setValue(range)"
  >
    <span></span>
  </div>
  <section class="editor-panel" aria-label="骨骼编辑" @keydown.esc.stop="emit('close')">
    <div class="editor-row">
      <h2>骨骼编辑</h2>
      <button
        :disabled="!canUndo"
        @click="
          pose.undo();
          sync();
        "
      >
        撤销
      </button>
      <button
        :disabled="!changed"
        @click="
          pose.clear();
          sync();
        "
      >
        清除调整
      </button>
      <button class="finish" @click="emit('close')">完成</button>
    </div>
    <div class="editor-row">
      <select
        ref="selector"
        aria-label="选择骨骼"
        :value="joint.id"
        @change="selectJoint(Number(($event.target as HTMLSelectElement).value))"
      >
        <optgroup v-for="group in groups" :key="group.name" :label="group.name">
          <option v-for="item in group.joints" :key="item.id" :value="item.id">
            {{ item.name || '骨骼'
            }}{{
              item.ik ? ' · IK' : item.arm && item.controller === item.id ? ' · 手臂 IK' : ''
            }}
            · #{{ item.id }}
          </option>
        </optgroup>
      </select>
      <button v-if="joint.controller !== undefined" class="mode" @click="toggleIk">
        {{ ik ? '转为 FK' : '转为 IK' }}
      </button>
    </div>
    <div v-if="driven" class="editor-row">
      <button class="mode" @click="selectJoint(joint.controller!)">调整手腕目标</button>
      <span>转为 FK 后可单独旋转</span>
    </div>
    <template v-else>
      <div class="editor-row">
        <div class="segments" role="group" aria-label="调整类型">
          <button
            :aria-pressed="!moving"
            :disabled="!joint.rotate"
            @click="
              channel = 'rotation';
              axis = 'z';
            "
          >
            旋转
          </button>
          <button
            :aria-pressed="moving"
            :disabled="!joint.move && !wristTarget"
            @click="
              channel = 'position';
              axis = 'x';
            "
          >
            移动
          </button>
        </div>
        <div class="segments" role="group" aria-label="局部轴">
          <button
            v-for="item in axes"
            :key="item"
            :aria-pressed="axis === item"
            @click="axis = item"
          >
            {{ item.toUpperCase() }}
          </button>
        </div>
      </div>
      <div class="editor-row">
        <input
          type="range"
          aria-label="调整幅度"
          :min="-range"
          :max="range"
          :step="step"
          :value="value"
          @pointerdown="sliderGesture = Symbol()"
          @pointerup="sliderGesture = undefined"
          @pointercancel="sliderGesture = undefined"
          @input="setValue(($event.target as HTMLInputElement).valueAsNumber, sliderGesture)"
        />
        <label class="number-field">
          <!-- Frame updates must preserve unfinished input until change commits it. -->
          <input
            v-memo="[value, range, step]"
            type="number"
            aria-label="调整数值"
            :min="-range"
            :max="range"
            :step="step"
            :value="value"
            @change="changeNumber"
          />
          <span v-if="!moving">°</span>
        </label>
      </div>
    </template>
    <div class="editor-row actions">
      <button @click="save">暂存姿势</button>
      <button :disabled="saved?.modelKey !== editor.modelKey" @click="restore">恢复姿势</button>
      <button :disabled="busy" @click="picker?.click()">
        {{ busy ? '载入中…' : motionName ? '更换 VMD' : '载入 VMD' }}
      </button>
      <input
        ref="picker"
        type="file"
        hidden
        accept=".vmd"
        aria-label="VMD 动作"
        @change="loadMotion"
      />
    </div>
    <div v-if="motionName" class="editor-row">
      <button :disabled="!pose.duration" @click="pose.togglePlayback()">
        {{ playing ? '暂停' : '播放' }}
      </button>
      <input
        type="range"
        aria-label="动作帧"
        :title="motionName"
        min="0"
        :max="pose.duration"
        :value="frame"
        @input="pose.seek(($event.target as HTMLInputElement).valueAsNumber)"
      />
      <span class="frame">{{ frame }} 帧</span>
      <button :disabled="busy" @click="removeMotion">卸载动作</button>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="driven" class="pose-note" role="status">当前关节跟随手腕目标</p>
    <p v-else-if="!message && wristTarget && moving" class="pose-note" role="status">
      {{ limited ? '目标超出手臂可达范围，已停在最近位置' : '拖动菱形手柄调整手腕目标' }}
    </p>
    <p v-else class="pose-note" role="status">
      {{
        message ||
        (joint.afterPhysics
          ? '物理后变换可能影响此骨骼'
          : moving
            ? '轻点选择关节，拖动菱形手柄移动'
            : '轻点选择关节，左右拖动圆形手柄旋转')
      }}
    </p>
  </section>
</template>
