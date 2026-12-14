<script setup lang="ts">
import { useTemplateRef } from 'vue';

import { themes } from './appearance';
import AppIcon from './AppIcon.vue';

defineProps<{ ready: boolean }>();
const emit = defineEmits<{ diagnostics: [] }>();
const theme = defineModel<keyof typeof themes>('theme', { required: true });
const reduced = defineModel<boolean>('reduced', { required: true });
const settings = useTemplateRef('settings');
const help = useTemplateRef('help');
defineExpose({ open: () => settings.value?.showModal() });
</script>

<template>
  <dialog ref="settings" aria-labelledby="settings-title">
    <div class="dialog-header">
      <h2 id="settings-title">设置</h2>
      <form method="dialog">
        <button aria-label="关闭设置"><AppIcon name="close" /></button>
      </form>
    </div>
    <h3>外观</h3>
    <div class="segments" role="group" aria-label="主题">
      <button
        v-for="(label, key) in themes"
        :key="key"
        :aria-pressed="theme === key"
        @click="theme = key"
      >
        {{ label }}
      </button>
    </div>
    <button role="switch" :aria-checked="reduced" class="row" @click="reduced = !reduced">
      减少动态效果<span class="switch"></span>
    </button>
    <h3>帮助与诊断</h3>
    <button class="row" @click="help?.showModal()">
      <AppIcon name="book" />操作说明<AppIcon name="next" />
    </button>
    <button
      v-if="ready"
      class="row"
      @click="
        settings?.close();
        emit('diagnostics');
      "
    >
      <AppIcon name="pulse" />性能诊断<AppIcon name="next" />
    </button>
    <p><AppIcon name="shield" /> 模型和动作文件仅在本机处理。</p>
  </dialog>
  <dialog ref="help" aria-labelledby="instructions">
    <div class="dialog-header">
      <h2 id="instructions">操作说明</h2>
      <form method="dialog">
        <button aria-label="关闭操作说明"><AppIcon name="close" /></button>
      </form>
    </div>
    <p>
      选择 ZIP、模型文件夹或 PMX
      和贴图。点击场景左下角的模型名称，查看缺失贴图、重置物理或更换模型。
    </p>
    <p>拖动场景旋转视角，双指捏合或滚轮缩放。右下角的取景复位会停止自转，恢复全身视角。</p>
    <p>
      在「鉴赏」里管理材质与配件。在「姿势」里轻点关节，左右拖动圆形手柄旋转，拖动菱形手柄移动。暂存只保留最近一次调整，刷新后清除。
    </p>
    <p>
      在「动作」里载入
      VMD，拖动时间轴停在选定帧。「舞台」可切换背景和网格。专注模式下退出后可继续编辑。
    </p>
  </dialog>
</template>
<style scoped>
h3 {
  font-size: 13px;
  color: var(--muted);
  margin: 16px 0 8px;
}

.row {
  border-bottom: 1px solid var(--line);
  width: 100%;
  justify-content: start;
  border-radius: 0;
  padding: 0;
  min-height: 54px;
}

.row > :last-child {
  margin-left: auto;
}

.switch {
  display: flex;
  width: 40px;
  height: 24px;
  border-radius: 20px;
  padding: 3px;
  background: var(--muted);
}

.switch::before {
  content: '';
  width: 18px;
  border-radius: 50%;
  background: white;
}

[aria-checked='true'] .switch {
  background: var(--gradient);
  justify-content: end;
}

p svg {
  vertical-align: middle;
  color: var(--accent);
}
</style>
