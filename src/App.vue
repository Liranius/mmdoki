<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, shallowRef, useTemplateRef } from 'vue';

import MaterialPanel from './MaterialPanel.vue';
import ModelImport from './ModelImport.vue';
import PerformancePanel from './PerformancePanel.vue';
import PosePanel from './PosePanel.vue';
import type { ModelInfo } from './scene/pmx';
import type { SavedPose } from './scene/poseEditor';
import type { mountViewer } from './scene/viewer';

import './style.css';
import './pose.css';

const canvas = useTemplateRef('canvas');
const help = useTemplateRef('help');
const performancePanel = useTemplateRef('performancePanel');
const status = ref<'loading' | 'ready' | 'error'>('loading');
const rotating = ref(false);
const wireframe = ref(false);
const grid = ref(true);
const viewer = shallowRef<ReturnType<typeof mountViewer>>();
const model = shallowRef<ModelInfo>();
const editing = ref<'pose' | 'materials'>();
const savedPose = shallowRef<SavedPose>();
const poseButton = useTemplateRef('poseButton');
const materialButton = useTemplateRef('materialButton');

async function closeEditor() {
  const trigger = editing.value === 'materials' ? materialButton : poseButton;
  editing.value = undefined;
  await nextTick();
  trigger.value?.focus();
}

async function start() {
  status.value = 'loading';
  try {
    const { mountViewer } = await import('./scene/viewer');
    if (!canvas.value) return;
    viewer.value = mountViewer(canvas.value);
    status.value = 'ready';
  } catch (error) {
    console.error(error);
    status.value = 'error';
  }
}

function stopRotation() {
  rotating.value = false;
  viewer.value?.setRotating(false);
}

function reset() {
  stopRotation();
  viewer.value?.reset();
}

onMounted(start);
onUnmounted(() => viewer.value?.dispose());
</script>

<template>
  <main :class="{ editing }">
    <header>
      <h1>
        <img src="/mmdoki-wordmark.svg" width="156" height="52" alt="MMDoki" />
      </h1>
      <span class="scene-name" :title="model?.name" aria-live="polite">{{
        model?.name ?? '初始场景'
      }}</span>
      <PerformancePanel v-if="viewer" ref="performancePanel" :monitor="viewer.diagnostics" />
      <button class="help" aria-label="操作说明" @click="help?.showModal()">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9.25" />
          <path d="M9 9a3 3 0 1 1 4.4 2.65Q12 12.4 12 14M12 17v.1" />
        </svg>
      </button>
    </header>

    <canvas
      ref="canvas"
      aria-label="三维预览"
      @pointermove="$event.buttons & 1 && viewer?.diagnostics.input('camera', $event.timeStamp)"
    />
    <p v-if="status === 'loading'" class="notice" role="status">正在准备场景…</p>
    <div v-else-if="status === 'error'" class="notice" role="alert">
      <p>场景加载失败，请检查浏览器是否支持 WebGL。</p>
      <button class="action" @click="start">重新加载</button>
    </div>
    <MaterialPanel
      v-else-if="editing === 'materials' && model"
      :materials="model.materials"
      @close="closeEditor"
    />
    <PosePanel
      v-else-if="editing === 'pose' && model"
      v-model="savedPose"
      :editor="model.editor"
      @edit="viewer?.diagnostics.input('joint', $event)"
      @close="closeEditor"
    />
    <footer v-else-if="viewer">
      <p v-if="model" class="hint" role="status">
        {{ model.rigidBodies ? '物理已开启 · ' + model.rigidBodies + ' 个刚体' : '模型无刚体' }}
        <template v-if="model.missing.length"
          ><span>·</span>{{ model.missing.length }} 张贴图未加载</template
        >
      </p>
      <p v-else class="hint">拖动旋转视角<span>·</span>双指或滚轮缩放</p>
      <div class="tools" role="group" aria-label="视图控制">
        <button
          :aria-pressed="rotating"
          @click="
            rotating = !rotating;
            viewer?.setRotating(rotating);
          "
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 10a9 9 0 0 1 15.5-4L21 9m0-5v5h-5m5 5a9 9 0 0 1-15.5 4L3 15m0 5v-5h5" />
          </svg>
          自转
        </button>
        <button
          :aria-pressed="wireframe"
          @click="
            wireframe = !wireframe;
            viewer?.setWireframe(wireframe);
          "
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m12 2 9 5v10l-9 5-9-5V7zm0 20V12L3 7m9 5 9-5" />
          </svg>
          线框
        </button>
        <button
          :aria-pressed="grid"
          @click="
            grid = !grid;
            viewer?.setGrid(grid);
          "
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M9 3v18m6 0V3M3 9h18m0 6H3" />
          </svg>
          网格
        </button>
        <button @click="reset">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4m-6 0H5a2 2 0 0 1-2-2v-4"
            />
            <circle cx="12" cy="12" r="3.5" />
          </svg>
          复位
        </button>
        <button
          v-if="model?.editor.pose.joints.length"
          ref="poseButton"
          @click="
            stopRotation();
            editing = 'pose';
          "
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="5" r="2.5" />
            <path d="M4 9l8 2 8-2m-8 2v4m-5 6 5-6 5 6" />
          </svg>
          骨骼
        </button>
        <button
          v-if="model"
          ref="materialButton"
          class="material-button"
          @click="
            stopRotation();
            editing = 'materials';
          "
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5" />
          </svg>
          材质
        </button>
        <ModelImport v-model="model" :viewer="viewer" @update:model-value="stopRotation" />
      </div>
    </footer>

    <dialog ref="help" aria-labelledby="instructions">
      <h2 id="instructions">操作说明</h2>
      <p>拖动场景旋转视角，用双指捏合或鼠标滚轮缩放。</p>
      <p>
        「自转」环绕模型旋转视角。「线框」显示三角面边缘。「复位」恢复初始视角、停止自转并重置物理。
      </p>
      <p>
        点击「导入」选择 ZIP、模型文件夹或 PMX
        和贴图。文件名乱码时可切换编码。打开「模型」可检查未加载的贴图、换模型或返回初始场景。
      </p>
      <p v-if="model">
        在「材质」中按名称查找并隐藏配件。更换动作会保留隐藏设置，恢复后按当前帧显示。更换模型会清空设置。
      </p>
      <p v-if="model">
        打开「骨骼」轻点关节或从列表选择。左右拖动圆形手柄旋转，拖动菱形手柄移动。清除调整可恢复原动作。暂存仅保留本页最近一次调整，刷新后清除。
      </p>
      <form method="dialog" class="help-actions">
        <button class="action">关闭</button>
        <button
          v-if="viewer"
          type="button"
          @click="
            help?.close();
            performancePanel?.open();
          "
        >
          性能诊断
        </button>
      </form>
    </dialog>
  </main>
</template>
