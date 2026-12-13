<script setup lang="ts">
import { shallowRef, ref, useTemplateRef } from 'vue';

import { filePath, pmxFiles } from './scene/localFiles';
import type { ModelInfo } from './scene/pmx';
import type { mountViewer } from './scene/viewer';

const { viewer } = defineProps<{ viewer: ReturnType<typeof mountViewer> }>();
const model = defineModel<ModelInfo | undefined>({ required: true });
const dialog = useTemplateRef('dialog');
const folder = useTemplateRef('folder');
const picker = useTemplateRef('picker');
const supportsFolder = 'webkitdirectory' in document.createElement('input');
const choices = shallowRef<File[]>([]);
const pending = shallowRef<File>();
const error = ref('');
let files: File[] = [];

function clearSelection() {
  pending.value = undefined;
  choices.value = [];
  files = [];
  error.value = '';
}

function close() {
  if (pending.value) viewer.cancelImport();
  clearSelection();
  dialog.value?.close();
}

async function load(file: File) {
  pending.value = file;
  error.value = '';
  try {
    const info = await viewer.importModel(file, files);
    if (!info) return;
    model.value = info;
    pending.value = undefined;
    close();
  } catch {
    if (pending.value === file) {
      error.value = '导入失败。请检查 PMX 文件是否完整、浏览器是否支持 WebAssembly，然后重试。';
    }
  } finally {
    if (pending.value === file) pending.value = undefined;
  }
}

function select(event: Event) {
  const input = event.target as HTMLInputElement;
  if (!input.files?.length) return;
  clearSelection();
  files = Array.from(input.files);
  input.value = '';
  choices.value = pmxFiles(files);
  if (!choices.value.length) error.value = '未找到 PMX 文件。请先解压模型包，再选择文件或文件夹。';
  if (choices.value.length === 1) void load(choices.value[0]!);
}

function unload() {
  viewer.showPreview();
  model.value = undefined;
  close();
}
</script>

<template>
  <button class="import" aria-haspopup="dialog" @click="dialog?.showModal()">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M3 7V5a1 1 0 0 1 1-1h5l2 3h9a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7ZM9 13.5h6m-3-3v6"
      />
    </svg>
    {{ model ? '模型' : '导入' }}
  </button>
  <input ref="picker" hidden type="file" multiple aria-label="PMX 和贴图" @change="select" />
  <input
    ref="folder"
    hidden
    type="file"
    multiple
    webkitdirectory
    aria-label="模型文件夹"
    @change="select"
  />
  <dialog ref="dialog" aria-labelledby="import-title" @cancel.prevent="close">
    <div class="dialog-header">
      <h2 id="import-title">{{ model ? '本地模型' : '导入 PMX' }}</h2>
      <button aria-label="关闭" @click="close">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6" /></svg>
      </button>
    </div>
    <p v-if="pending" role="status">正在加载 {{ pending.name }}，准备贴图和物理…</p>
    <template v-else>
      <template v-if="model">
        <p>
          <strong>{{ model.name }}</strong> · {{ model.rigidBodies }} 个刚体
        </p>
        <details v-if="model.missing.length" open>
          <summary>{{ model.missing.length }} 张贴图未加载</summary>
          <ul>
            <li v-for="path in model.missing" :key="path">{{ path }}</li>
          </ul>
        </details>
      </template>
      <p v-if="error" role="alert">{{ error }}</p>
      <template v-if="choices.length > 1">
        <p>选择要打开的 PMX</p>
        <div class="choices">
          <button v-for="(file, i) in choices" :key="i" @click="load(file)">
            {{ filePath(file) }}
          </button>
        </div>
      </template>
      <p v-if="supportsFolder">
        选择包含 PMX 和贴图的文件夹，保留原来的目录结构。也可以同时选择 PMX 和贴图文件。
      </p>
      <p v-else>请同时选择 PMX 和贴图文件，贴图按文件名匹配。</p>
      <div class="pickers">
        <button v-if="supportsFolder" class="action" @click="folder?.click()">选择文件夹</button>
        <button :class="{ action: !supportsFolder }" @click="picker?.click()">选择文件</button>
      </div>
      <p class="privacy">文件仅在本机处理，刷新后需重新选择。</p>
      <button v-if="model" class="unload" @click="unload">返回初始场景</button>
    </template>
  </dialog>
</template>
