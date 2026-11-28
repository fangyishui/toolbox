<script setup lang="ts">
import { ref, watch } from "vue";
import { useAppStore } from "../../stores/appStore";

const appStore = useAppStore();

const layout = ref<"left-right" | "top-bottom">(appStore.layout);
const winWidth = ref<number>(appStore.windowWidth);
const winHeight = ref<number>(appStore.windowHeight);

// 是否在 Tauri 桌面端运行
const isTauriEnv = typeof window !== "undefined" && "__TAURI__" in window;

watch(() => appStore.layout, (newVal) => {
  layout.value = newVal;
});
watch(() => appStore.windowWidth, (newVal) => { winWidth.value = newVal; });
watch(() => appStore.windowHeight, (newVal) => { winHeight.value = newVal; });

function handleLayoutChange(val: string | number | boolean): void {
  appStore.setLayout(String(val) as "left-right" | "top-bottom");
}

// 应用窗口大小并持久化
function applyWinSize(): void {
  appStore.setWindowSize(winWidth.value, winHeight.value);
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h3 class="text-base font-semibold leading-6 text-gray-900 dark:text-white">布局设置</h3>
      <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">切换工具箱的主界面布局模式，实时生效并自动保存。</p>
    </div>

    <div class="space-y-4 pt-2 border-t border-gray-100 dark:border-[#2d2d2d]">
      <div class="flex flex-col space-y-3">
        <label class="text-xs font-bold text-gray-700 dark:text-gray-300">布局模式</label>
        <el-radio-group
          :model-value="layout"
          @change="handleLayoutChange"
          size="default"
        >
          <el-radio-button value="left-right">
            <div class="flex items-center space-x-1.5">
              <el-icon><Right /></el-icon>
              <span>左右布局</span>
            </div>
          </el-radio-button>
          <el-radio-button value="top-bottom">
            <div class="flex items-center space-x-1.5">
              <el-icon><Rank /></el-icon>
              <span>上下布局</span>
            </div>
          </el-radio-button>
        </el-radio-group>
      </div>

      <div class="mt-4 p-4 rounded-lg bg-gray-50 dark:bg-[#252526] border border-gray-200 dark:border-[#3c3c3c]">
        <p class="text-xs text-gray-500 dark:text-gray-400">
          当前模式：<span class="font-bold text-gray-700 dark:text-gray-300">{{ layout === 'left-right' ? '左右布局' : '上下布局' }}</span>
        </p>
        <p class="text-xs text-gray-400 dark:text-gray-500 mt-1">
          下次启动时将自动恢复此布局设置。
        </p>
      </div>

      <!-- 窗口大小（桌面端记忆） -->
      <div class="flex flex-col space-y-3 pt-4 border-t border-gray-100 dark:border-[#2d2d2d]">
        <label class="text-xs font-bold text-gray-700 dark:text-gray-300">窗口大小</label>
        <div class="flex items-center space-x-3">
          <el-input-number v-model="winWidth" :min="900" :max="3840" :step="10" size="small" controls-position="right" />
          <span class="text-gray-400 text-sm">×</span>
          <el-input-number v-model="winHeight" :min="600" :max="2160" :step="10" size="small" controls-position="right" />
          <el-button size="small" type="primary" @click="applyWinSize">应用</el-button>
        </div>
        <p class="text-xs text-gray-400 dark:text-gray-500">
          宽 × 高（像素），保存后下次启动自动恢复；手动拖拽窗口边缘调整的大小也会自动记忆。
          当前：<span class="font-mono">{{ appStore.windowWidth }} × {{ appStore.windowHeight }}</span>
        </p>
        <p v-if="!isTauriEnv" class="text-xs text-amber-500">
          浏览器预览模式下无法改变窗口大小，设置仍会被保存。
        </p>
      </div>
    </div>
  </div>
</template>
