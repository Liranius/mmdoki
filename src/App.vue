<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue';

import { useAppearance } from './appearance';
import AppIcon from './AppIcon.vue';
import AppSettings from './AppSettings.vue';
import MaterialPanel from './MaterialPanel.vue';
import ModelImport from './ModelImport.vue';
import MotionPanel from './MotionPanel.vue';
import PerformancePanel from './PerformancePanel.vue';
import PosePanel from './PosePanel.vue';
import type { ModelInfo } from './scene/pmx';
import type { SavedPose } from './scene/poseEditor';
import type { mountViewer } from './scene/viewer';
import ToolPanel from './ToolPanel.vue';
import { useBackNavigation } from './useBackNavigation';
import { useGestureOwner } from './useGestureOwner';

import './style.css';
import './pose.css';

const areas = {
  view: { label: '鉴赏', title: '镜头与显示', icon: 'eye' },
  pose: { label: '姿势', title: '骨骼编辑', icon: 'pose' },
  motion: { label: '动作', title: '动作播放', icon: 'film' },
  stage: { label: '舞台', title: '舞台背景', icon: 'paint' },
} as const;
type Area = keyof typeof areas;
const shots = { full: '全身', half: '半身', close: '特写' };
const backgrounds = { soda: '心动汽水', peach: '蜜桃夕照', plain: '素色影棚' };
const { theme, reduced, isDark } = useAppearance();
const home = ref(true);
const area = ref<Area>('view');
const focusMode = ref(false);
const folded = ref(false);
const materials = ref(false);
const background = ref<keyof typeof backgrounds>('soda');
const workspace = computed(() => !home.value && !focusMode.value);
const expanded = computed(() => workspace.value && !folded.value);
const showMaterials = computed(() => area.value === 'view' && materials.value);
const canvas = useTemplateRef('canvas');
const { pointerDown, touchStart } = useGestureOwner(canvas);
const performancePanel = useTemplateRef('performancePanel');
const settings = useTemplateRef('settings');
const importer = useTemplateRef('importer');
const panel = useTemplateRef('panel');
const materialPanel = useTemplateRef('materialPanel');
const posePanel = useTemplateRef('posePanel');
const materialButton = useTemplateRef('materialButton');
const resume = useTemplateRef('resume');
const focusButton = useTemplateRef('focusButton');
const status = ref<'loading' | 'ready' | 'error'>('loading');
const rotating = ref(false);
const wireframe = ref(false);
const grid = ref(true);
const viewer = shallowRef<ReturnType<typeof mountViewer>>();
const model = shallowRef<ModelInfo>();
const savedPose = shallowRef<SavedPose>();
const session = ref(0);

// Focus mode only hides the current tool. Leaving it should return focus to
// the toggle, without running the initial focus action for that tool again.
const currentTool = computed(() => {
  if (home.value || folded.value) return null;
  if (showMaterials.value) return materialPanel.value;
  return area.value === 'pose' ? posePanel.value : null;
});
watch(currentTool, async () => {
  await nextTick();
  if (expanded.value) currentTool.value?.focus();
});

async function start() {
  status.value = 'loading';
  try {
    const { mountViewer } = await import('./scene/viewer');
    if (!canvas.value) return;
    viewer.value = mountViewer(canvas.value);
    viewer.value.setGrid(false);
    status.value = 'ready';
  } catch (error) {
    console.error(error);
    status.value = 'error';
  }
}

function setRotation(value: boolean) {
  rotating.value = value;
  viewer.value?.setRotating(value);
}

function frame(shot: keyof typeof shots = 'full') {
  setRotation(false);
  viewer.value?.frame(shot);
}

function pause() {
  setRotation(false);
  model.value?.editor.pose.pausePlayback();
}

function hasUnsavedPose() {
  const pose = model.value?.editor.pose;
  return !!pose?.changed && savedPose.value?.edits !== pose.snapshot();
}

async function goHome() {
  pause();
  home.value = true;
  if (!model.value) viewer.value?.setGrid(false);
  await nextTick();
  resume.value?.focus();
}

async function enter() {
  home.value = false;
  viewer.value?.setGrid(grid.value);
  await nextTick();
  if (!currentTool.value) focusButton.value?.focus();
}

function changeModel(next: ModelInfo | undefined) {
  model.value = next;
  session.value++;
  area.value = 'view';
  folded.value = materials.value = wireframe.value = false;
  setRotation(false);
  viewer.value?.setWireframe(false);
  if (next) void enter();
  else void goHome();
}

function navigate(next: Area) {
  area.value = next;
  folded.value = false;
  if (next === 'pose') setRotation(false);
}

async function closeMaterials() {
  materials.value = false;
  await nextTick();
  materialButton.value?.focus();
}

function fold() {
  folded.value = true;
  panel.value?.focus();
}

async function toggleFocus() {
  focusMode.value = !focusMode.value;
  await nextTick();
  focusButton.value?.focus({ preventScroll: true });
}

const sceneDepth = computed(() => {
  if (home.value) return 0;
  const tools = folded.value ? 0 : showMaterials.value ? 2 : 1;
  return 1 + tools + Number(focusMode.value);
});
useBackNavigation(sceneDepth, () => {
  if (focusMode.value) void toggleFocus();
  else if (showMaterials.value && !folded.value) void closeMaterials();
  else if (!folded.value) fold();
  else void goHome();
});

onMounted(start);
onUnmounted(() => {
  viewer.value?.dispose();
});
</script>
<template>
  <main
    :class="{ home, focus: focusMode, dark: isDark, reduced }"
    :data-stage="home && !model ? 'soda' : background"
    :data-area="area"
    @pointerdown.capture="pointerDown"
    @touchstart.capture="touchStart"
  >
    <div id="viewport">
      <div v-if="(home && !model) || background !== 'plain'" class="decoration" aria-hidden="true">
        <div class="orbit"></div>
        <AppIcon name="sparkle" /><i></i>
      </div>
      <header>
        <button v-if="workspace" class="round" aria-label="返回首页" @click="goHome">
          <AppIcon name="home" />
        </button>
        <h1 v-if="!focusMode">
          <img src="/mmdoki-wordmark.svg" width="156" height="52" alt="MMDoki" />
        </h1>
        <div v-show="!focusMode" class="utilities">
          <PerformancePanel v-if="viewer" ref="performancePanel" :monitor="viewer.diagnostics" />
          <button
            class="round"
            :aria-label="isDark ? '切换浅色' : '切换深色'"
            @click="theme = isDark ? 'light' : 'dark'"
          >
            <AppIcon :name="isDark ? 'sun' : 'moon'" />
          </button>
          <button
            v-if="home"
            class="round"
            aria-label="设置"
            @click="
              pause();
              settings?.open();
            "
          >
            <AppIcon name="settings" />
          </button>
        </div>
        <button
          v-if="!home"
          ref="focusButton"
          class="round focus-button"
          :aria-label="focusMode ? '退出专注' : '进入专注'"
          @click="toggleFocus"
        >
          <AppIcon :name="focusMode ? 'collapse' : 'expand'" />
        </button>
      </header>
      <canvas
        ref="canvas"
        aria-label="三维预览"
        @pointermove="$event.buttons & 1 && viewer?.diagnostics.input('camera', $event.timeStamp)"
      />
      <div id="playback"></div>
      <div v-if="!home" class="scene-bar">
        <button
          v-if="!focusMode"
          class="nameplate"
          :aria-label="model ? '模型' : '导入模型'"
          aria-haspopup="dialog"
          @click="importer?.open()"
        >
          <span class="clip"
            ><strong class="scene-name clip" :title="model?.name">{{
              model ? model.name.replace(/\.pmx$/i, '') || model.name : '初始场景'
            }}</strong>
            <small v-if="model && area === 'view' && !materials" role="status">
              <template v-if="model.missing.length"
                >{{ model.missing.length }} 张贴图未加载</template
              >
              <template v-else-if="model.rigidBodies"
                >物理已开启<span class="body-count">
                  · {{ model.rigidBodies }} 个刚体</span
                ></template
              >
              <template v-else>模型无刚体</template>
            </small>
            <small v-else>{{ model ? 'PMX' : '导入模型' }}</small></span
          >
          <AppIcon name="down" />
        </button>
        <button class="round" aria-label="取景复位" @click="frame()">
          <AppIcon name="center" />
        </button>
      </div>
    </div>
    <section v-if="home" class="welcome">
      <p v-if="status === 'loading'" role="status">正在准备场景…</p>
      <div v-else-if="status === 'error'" role="alert">
        <p>场景加载失败，请检查浏览器是否支持 WebGL。</p>
        <button class="action" @click="start">重新加载</button>
      </div>
      <template v-else>
        <h2 class="clip">{{ model?.name ?? '打开你的第一个模型' }}</h2>
        <p v-if="model">上次在「{{ areas[area].label }}」工作区<br />当前场景和调整已保留</p>
        <p v-else>选择 ZIP 模型包或 PMX 和贴图<br />文件仅在本机处理，刷新后需重新选择</p>
        <button v-if="model" ref="resume" class="action" @click="enter">
          <AppIcon name="arrow" />返回舞台
        </button>
        <button :class="model ? 'soft' : 'action'" aria-haspopup="dialog" @click="importer?.open()">
          <AppIcon name="folder" />导入模型
        </button>
        <button v-if="!model" ref="resume" class="soft" @click="enter">
          <AppIcon name="cube" />预览初始场景
        </button>
      </template>
    </section>
    <ToolPanel
      v-if="viewer"
      v-show="workspace"
      ref="panel"
      v-model="folded"
      :title="showMaterials ? '材质与配件' : areas[area].title"
    >
      <section
        v-show="area === 'view' && !materials"
        class="editor-panel"
        role="group"
        aria-label="视图控制"
      >
        <div class="segments">
          <button v-for="(label, shot) in shots" :key="shot" @click="frame(shot)">
            {{ label }}
          </button>
        </div>
        <div class="editor-row actions">
          <button :aria-pressed="rotating" @click="setRotation(!rotating)">
            <AppIcon name="spin" />自转
          </button>
          <button
            :aria-pressed="wireframe"
            @click="
              wireframe = !wireframe;
              viewer?.setWireframe(wireframe);
            "
          >
            <AppIcon name="wire" />线框
          </button>
          <button
            v-if="model"
            ref="materialButton"
            @click="
              setRotation(false);
              materials = true;
            "
          >
            <AppIcon name="layers" />材质
          </button>
        </div>
      </section>
      <section v-show="area === 'stage'" class="editor-panel">
        <div class="editor-row actions">
          <button
            v-for="(label, value) in backgrounds"
            :key="value"
            class="swatch"
            :data-color="value"
            :aria-pressed="background === value"
            @click="background = value"
          >
            <span><AppIcon v-if="background === value" name="tick" /></span>{{ label }}
          </button>
        </div>
        <button
          :aria-pressed="grid"
          @click="
            grid = !grid;
            viewer?.setGrid(grid);
          "
        >
          <AppIcon name="grid" />网格
        </button>
      </section>
      <div v-if="model" :key="session">
        <MaterialPanel
          ref="materialPanel"
          :active="showMaterials && expanded"
          :materials="model.materials"
          @close="closeMaterials"
        />
        <PosePanel
          v-if="model.editor.pose.joints.length"
          ref="posePanel"
          v-model="savedPose"
          :active="area === 'pose' && expanded"
          :editor="model.editor"
          @edit="viewer?.diagnostics.input('joint', $event)"
          @close="fold"
        />
        <p v-else-if="area === 'pose'">这个模型没有可编辑的骨骼。</p>
        <MotionPanel
          :active="area === 'motion' && expanded"
          :compact="workspace && (area !== 'motion' || folded)"
          :editor="model.editor"
        />
      </div>
      <button
        v-else-if="area === 'pose' || area === 'motion'"
        class="action"
        @click="importer?.open()"
      >
        <AppIcon name="folder" />导入模型
      </button>
    </ToolPanel>
    <nav v-if="workspace" aria-label="工作区">
      <button
        v-for="(item, key) in areas"
        :key="key"
        :aria-current="area === key ? 'page' : undefined"
        @click="navigate(key)"
      >
        <span><AppIcon :name="item.icon" /></span>{{ item.label }}
      </button>
    </nav>
    <ModelImport
      v-if="viewer"
      ref="importer"
      :model-value="model"
      :viewer="viewer"
      :has-unsaved-pose="hasUnsavedPose"
      @update:model-value="changeModel"
    />
    <AppSettings
      ref="settings"
      v-model:theme="theme"
      v-model:reduced="reduced"
      :ready="!!viewer"
      @diagnostics="performancePanel?.open()"
    />
  </main>
</template>
