<script setup lang="ts">
import { onMounted, onUnmounted, ref, useTemplateRef } from 'vue';

import type { mountViewer } from './scene/viewer';

import './style.css';

const canvas = useTemplateRef('canvas');
const help = useTemplateRef('help');
const status = ref<'loading' | 'ready' | 'error'>('loading');
const rotating = ref(false);
const wireframe = ref(false);
const grid = ref(true);
let viewer: ReturnType<typeof mountViewer> | undefined;

async function start() {
  status.value = 'loading';
  try {
    const { mountViewer } = await import('./scene/viewer');
    if (!canvas.value) return;
    viewer = mountViewer(canvas.value);
    status.value = 'ready';
  } catch (error) {
    console.error(error);
    status.value = 'error';
  }
}

function reset() {
  rotating.value = false;
  viewer?.setRotating(false);
  viewer?.reset();
}

onMounted(start);
onUnmounted(() => viewer?.dispose());
</script>

<template>
  <main>
    <header>
      <h1>
        <img src="/mmdoki-wordmark.svg" width="156" height="52" alt="MMDoki" />
      </h1>
      <span class="scene-name">初始场景</span>
      <button class="help" aria-label="操作说明" @click="help?.showModal()">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9.25" />
          <path d="M9 9a3 3 0 1 1 4.4 2.65Q12 12.4 12 14M12 17v.1" />
        </svg>
      </button>
    </header>

    <canvas ref="canvas" aria-label="三维预览" />
    <p v-if="status === 'loading'" class="notice" role="status">正在准备场景…</p>
    <div v-else-if="status === 'error'" class="notice" role="alert">
      <p>场景加载失败，请检查浏览器是否支持 WebGL。</p>
      <button class="action" @click="start">重新加载</button>
    </div>
    <footer v-else>
      <p class="hint">拖动旋转视角<span>·</span>双指或滚轮缩放</p>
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
      </div>
    </footer>

    <dialog ref="help" aria-labelledby="instructions">
      <h2 id="instructions">操作说明</h2>
      <p>拖动场景旋转视角，用双指捏合或鼠标滚轮缩放。</p>
      <p>「自转」让物体持续旋转。「线框」显示三角面边缘。「复位」恢复初始视角并停止自转。</p>
      <p>这是由代码生成的测试场景，当前版本尚未开放本地模型导入。</p>
      <form method="dialog"><button class="action">关闭</button></form>
    </dialog>
  </main>
</template>
