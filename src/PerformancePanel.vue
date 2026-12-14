<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, useTemplateRef } from 'vue';

import type { mountViewer } from './scene/viewer';

type Monitor = ReturnType<typeof mountViewer>['diagnostics'];
const { monitor } = defineProps<{ monitor: Monitor }>();
const dialog = useTemplateRef('dialog');
const report = shallowRef<ReturnType<Monitor['report']>>();
const fps = ref<number | null>(null);
const running = ref(false);
const model = computed(() => report.value?.scene.model);
const download = computed(
  () =>
    'data:application/json;charset=utf-8,' +
    encodeURIComponent(JSON.stringify(report.value, null, 2)),
);
let timer: number | undefined;

function open() {
  report.value = monitor.report();
  dialog.value?.showModal();
}

function start() {
  monitor.start();
  running.value = true;
  timer = window.setInterval(() => {
    fps.value = monitor.fps;
  }, 1000);
  dialog.value?.close();
}

function clear() {
  window.clearInterval(timer);
  monitor.clear();
  running.value = false;
  fps.value = null;
  report.value = undefined;
}

function ms(value: number | null) {
  return value === null ? '未测' : value + ' ms';
}

function size(value: number | null) {
  return value === null ? '未测' : value + ' MiB';
}

defineExpose({ open });
onBeforeUnmount(clear);
</script>

<template>
  <button v-if="running" class="fps" aria-label="查看性能诊断" @click="open">
    {{ fps === null ? '采样中' : Math.round(fps) + ' FPS' }}
  </button>
  <dialog ref="dialog" class="model-dialog diagnostics" aria-labelledby="diagnostics-title">
    <div class="dialog-header">
      <h2 id="diagnostics-title">性能诊断</h2>
      <form method="dialog"><button aria-label="关闭性能诊断">关闭</button></form>
    </div>
    <template v-if="report">
      <p class="caption">打开面板时的快照 · {{ report.frames.count }} 个帧间隔</p>
      <dl>
        <div>
          <dt>平均帧率</dt>
          <dd>{{ report.fps === null ? '未测' : report.fps + ' FPS' }}</dd>
        </div>
        <div>
          <dt>帧间隔 P95</dt>
          <dd>{{ ms(report.frames.p95Ms) }}</dd>
        </div>
        <div>
          <dt>相机输入 P95 · {{ report.camera.count }} 次</dt>
          <dd>{{ ms(report.camera.p95Ms) }}</dd>
        </div>
        <div>
          <dt>关节输入 P95 · {{ report.joint.count }} 次</dt>
          <dd>{{ ms(report.joint.p95Ms) }}</dd>
        </div>
        <div>
          <dt>JS 堆估计</dt>
          <dd>{{ size(report.scene.jsHeapMiB) }}</dd>
        </div>
        <div>
          <dt>WASM 容量</dt>
          <dd>{{ size(report.scene.wasmMiB) }}</dd>
        </div>
        <div>
          <dt>场景 / 网格 / 缓存纹理</dt>
          <dd>
            {{ report.scene.scenes }} / {{ report.scene.meshes }} / {{ report.scene.textures }}
          </dd>
        </div>
      </dl>
      <p class="caption">
        P95 表示 95% 的样本不超过此值。输入计时到场景渲染调用返回。内存不含完整 GPU 和系统开销。
      </p>
      <p v-if="model">
        单线程 WASM · {{ model.triangles }} 个三角面 · {{ model.bones }} 根骨骼 ·
        {{ model.rigidBodies }} 个刚体 · {{ model.selfJoints }} 个自连接关节
      </p>
      <details v-if="report.history.length">
        <summary>场景记录（{{ report.history.length }}）</summary>
        <table>
          <thead>
            <tr>
              <th>场景</th>
              <th>载入首帧</th>
              <th>纹理</th>
              <th>WASM</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(entry, index) in report.history" :key="index">
              <td>{{ entry.scene.model ? 'PMX' : '预览' }}</td>
              <td>{{ ms(entry.firstFrameMs) }}</td>
              <td>{{ entry.scene.textures }}</td>
              <td>{{ size(entry.scene.wasmMiB) }}</td>
            </tr>
          </tbody>
        </table>
      </details>
      <div class="controls">
        <button @click="clear">结束并清空</button>
        <a :href="download" download="mmdoki-diagnostics.json">保存报告</a>
      </div>
    </template>
    <template v-else>
      <p>记录帧率、相机与关节输入延迟、可用的内存指标和最近 20 次场景记录。</p>
      <p>
        开始后，点顶部帧率查看快照。切换场景会重新统计帧率和输入延迟。样本只保存在本页，报告不含文件名或路径。
      </p>
      <button class="action" @click="start">开始记录</button>
    </template>
  </dialog>
</template>

<style scoped>
.fps {
  -webkit-tap-highlight-color: transparent;
  pointer-events: auto;
  flex: none;
  padding-inline: 8px;
  margin-left: auto;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  color: var(--accent);
  background: var(--surface);
}

.diagnostics {
  font-variant-numeric: tabular-nums;
}

.caption {
  font-size: 13px;
}

dl {
  font-size: 14px;
  margin: 12px 0;
}

dl div,
.controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

dl div {
  padding-block: 5px;
  border-bottom: 1px solid var(--line);
}

dd {
  margin: 0;
  font-weight: 650;
}

details {
  margin-top: 12px;
  color: var(--accent);
}

summary {
  line-height: 44px;
}

table {
  width: 100%;
  text-align: right;
  font-size: 12px;
}

.controls {
  margin-top: 12px;
}

.controls a {
  display: grid;
  place-items: center;
  min-height: 44px;
  padding-inline: 16px;
  border-radius: 14px;
  background: #6038cc;
  color: #fff;
  text-decoration: none;
  font-weight: 650;
}
</style>
