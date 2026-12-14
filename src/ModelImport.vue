<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef, ref, useTemplateRef } from 'vue';

import AppIcon from './AppIcon.vue';
import { ArchiveError, filePath, isZip, modelChoices, type ModelFile } from './scene/localFiles';
import type { ModelInfo } from './scene/pmx';
import type { mountViewer } from './scene/viewer';
import type { Archive, Encoding } from './scene/zip';

const { viewer, hasUnsavedPose } = defineProps<{
  viewer: ReturnType<typeof mountViewer>;
  hasUnsavedPose: () => boolean;
}>();
const confirmation = useTemplateRef('confirmation');
const closing = ref(false);
let resolveChange: ((confirmed: boolean) => void) | undefined;

function answer(confirmed: boolean) {
  // Native close events are queued and may arrive after the next prompt opens.
  confirmation.value?.close();
  resolveChange?.(confirmed);
  resolveChange = undefined;
}

function confirmChange(unloading = false) {
  const modal = confirmation.value;
  if (!modal || !hasUnsavedPose()) return true;
  closing.value = unloading;
  return new Promise<boolean>((resolve) => {
    resolveChange = resolve;
    modal.showModal();
  });
}
const model = defineModel<ModelInfo | undefined>({ required: true });
const dialog = useTemplateRef('dialog');
const folder = useTemplateRef('folder');
const picker = useTemplateRef('picker');
const zip = useTemplateRef('zip');
const supportsFolder = 'webkitdirectory' in document.createElement('input');

interface Level {
  files: readonly ModelFile[];
  archive?: Archive;
  encoding?: Encoding;
}

const levels = shallowRef<Level[]>([]);
const current = computed(() => levels.value.at(-1));
const choices = computed(() => modelChoices(current.value?.files ?? []));
const showChoices = computed(
  () => choices.value.length > 1 || (!!current.value?.archive && choices.value.length > 0),
);
const canGoBack = computed(
  () =>
    levels.value.length > 2 ||
    (levels.value.length === 2 && modelChoices(levels.value[0]!.files).length > 1),
);
const pending = shallowRef<ModelFile>();
const error = ref('');
let selection = new AbortController();

function clearSelection() {
  selection.abort();
  if (pending.value) viewer.cancelImport();
  for (const level of levels.value) void level.archive?.close();
  levels.value = [];
  pending.value = undefined;
  error.value = '';
}

onBeforeUnmount(clearSelection);

function shortName(name: string) {
  const chars = Array.from(name);
  return chars.length > 24 ? chars.slice(0, 14).join('') + '…' + chars.slice(-8).join('') : name;
}

function close() {
  clearSelection();
  dialog.value?.close();
}

function back() {
  void current.value?.archive?.close();
  levels.value = levels.value.slice(0, -1);
  error.value = '';
}

function changeEncoding(event: Event) {
  const archive = current.value?.archive;
  if (!archive) return;
  const encoding = (event.target as HTMLSelectElement).value as Encoding;
  try {
    levels.value = [
      ...levels.value.slice(0, -1),
      { archive, encoding, files: archive.files(encoding) },
    ];
    error.value = '';
  } catch {
    error.value = '无法按该编码读取目录，请换一种编码。';
  }
}

async function load(file: ModelFile) {
  const { signal } = selection;
  pending.value = file;
  error.value = '';
  try {
    while (isZip(file)) {
      const { openArchive } = await import('./scene/zip');
      const archive = await openArchive(file, signal, current.value?.archive);
      if (signal.aborted) {
        await archive.close();
        return;
      }
      try {
        levels.value = [
          ...levels.value,
          { archive, encoding: archive.encoding, files: archive.files() },
        ];
      } catch (cause) {
        await archive.close();
        throw cause;
      }
      // Disambiguate legacy filenames before loading even a single candidate.
      if (archive.encoding || choices.value.length !== 1) return;
      file = choices.value[0]!;
      pending.value = file;
    }
    if (!(await confirmChange()) || signal.aborted) return;
    const info = await viewer.importModel(file, current.value!.files);
    if (signal.aborted || !info) return;
    model.value = info;
    pending.value = undefined;
    close();
  } catch (cause) {
    if (!signal.aborted)
      error.value =
        cause instanceof ArchiveError
          ? cause.message
          : '导入失败。请检查模型文件是否完整，然后重试。';
  } finally {
    if (!signal.aborted) pending.value = undefined;
  }
}

function select(event: Event) {
  const input = event.target as HTMLInputElement;
  if (!input.files?.length) return;
  clearSelection();
  selection = new AbortController();
  levels.value = [{ files: Array.from(input.files) }];
  input.value = '';
  if (choices.value.length === 1) void load(choices.value[0]!);
}

async function unload() {
  if (!(await confirmChange(true))) return;
  viewer.showPreview();
  model.value = undefined;
  close();
}
defineExpose({ open: () => dialog.value?.showModal() });
</script>

<template>
  <dialog ref="confirmation" aria-labelledby="confirm-title" @cancel.prevent="answer(false)">
    <h2 id="confirm-title">{{ closing ? '关闭当前模型？' : '切换模型？' }}</h2>
    <p>当前模型的姿势和 IK 调整尚未暂存。继续后这些调整会丢失。</p>
    <div class="pickers">
      <button @click="answer(false)">取消</button>
      <button class="action" @click="answer(true)">{{ closing ? '继续关闭' : '继续切换' }}</button>
    </div>
  </dialog>
  <input
    ref="zip"
    hidden
    type="file"
    accept=".zip,application/zip"
    aria-label="ZIP 模型包"
    @change="select"
  />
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
  <dialog ref="dialog" class="model-dialog" aria-labelledby="import-title" @cancel.prevent="close">
    <div class="dialog-header">
      <h2 id="import-title">
        {{ showChoices ? '选择模型' : model ? '本地模型' : '导入模型' }}
      </h2>
      <template v-if="!pending">
        <button v-if="canGoBack" class="back" @click="back">← 返回上一级</button>
        <button v-else-if="showChoices" class="back" @click="clearSelection">重新选择文件</button>
      </template>
      <button aria-label="关闭" @click="close">
        <AppIcon name="close" />
      </button>
    </div>
    <p v-if="pending" role="status">
      {{ isZip(pending) ? '正在读取压缩包' : '正在加载模型' }}「{{ pending.name }}」…
    </p>
    <template v-else>
      <template v-if="model && !showChoices && !current?.archive">
        <p>
          <strong>{{ model.name }}</strong> · {{ model.rigidBodies }} 个刚体
        </p>
        <button
          v-if="model.rigidBodies"
          @click="
            viewer.resetPhysics();
            close();
          "
        >
          <AppIcon name="refresh" />重置物理
        </button>
        <details v-if="model.missing.length" open>
          <summary>{{ model.missing.length }} 张贴图未加载</summary>
          <ul>
            <li v-for="path in model.missing" :key="path">{{ path }}</li>
          </ul>
        </details>
      </template>
      <label v-if="current?.encoding" class="encoding">
        文件名编码
        <select :value="current.encoding" @change="changeEncoding">
          <option value="gb18030">中文 GB18030</option>
          <option value="shift_jis">日文 Shift_JIS</option>
        </select>
      </label>
      <p v-if="error" role="alert">{{ error }}{{ model ? '当前模型已保留。' : '' }}</p>
      <p v-else-if="current && !choices.length" role="alert">
        未找到 PMX 文件或 ZIP 模型包，请重新选择。
      </p>
      <template v-if="showChoices">
        <p class="choice-hint">选择要打开的 PMX 或内层 ZIP</p>
        <div class="choices">
          <button
            v-for="(file, i) in choices"
            :key="i"
            :aria-label="filePath(file)"
            :title="filePath(file)"
            @click="load(file)"
          >
            <span class="kind" aria-hidden="true">{{ isZip(file) ? 'ZIP' : 'PMX' }}</span>
            <span>
              <bdi>{{ shortName(file.name) }}</bdi>
              <small v-if="filePath(file) !== file.name">{{
                filePath(file).slice(0, -file.name.length - 1)
              }}</small>
            </span>
          </button>
        </div>
      </template>
      <p v-else-if="!current">
        直接打开 ZIP 模型包，或同时选择 PMX 和贴图文件。{{
          supportsFolder ? '贴图分散在子目录时，可选择整个文件夹。' : ''
        }}
      </p>
      <template v-if="!showChoices">
        <button class="zip-action" @click="zip?.click()">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 3h8l5 5v13H5V3h1m8 0v5h5M10 3v2m2 0v2m-2 0v2m2 0v2m-3 2h4v4H9z" />
          </svg>
          选择 ZIP
        </button>
        <div class="pickers">
          <button v-if="supportsFolder" @click="folder?.click()">选择文件夹</button>
          <button @click="picker?.click()">选择文件</button>
        </div>
        <p class="privacy">文件仅在本机处理，刷新后需重新选择。</p>
        <button v-if="model && !current?.archive" class="unload" @click="unload">关闭模型</button>
      </template>
    </template>
  </dialog>
</template>
