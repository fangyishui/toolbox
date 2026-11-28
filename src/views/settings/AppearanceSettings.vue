<template>
  <div class="space-y-6">
    <div>
      <h3 class="text-base font-semibold leading-6 text-gray-900 dark:text-white">外观设置</h3>
      <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">调整工具箱的配色、字体大小和整体缩放等级，达到最舒适的视觉体验。</p>
    </div>

    <div class="space-y-4 pt-2 border-t border-gray-100 dark:border-[#2d2d2d]">
      <!-- 1. 主题切换 -->
      <div class="flex flex-col space-y-2">
        <label class="text-xs font-bold text-gray-700 dark:text-gray-300">主题模式</label>
        <el-radio-group v-model="theme" @change="handleThemeChange" size="default">
          <el-radio-button value="light">
            <div class="flex items-center space-x-1">
              <el-icon><Sun /></el-icon>
              <span>浅色模式</span>
            </div>
          </el-radio-button>
          <el-radio-button value="dark">
            <div class="flex items-center space-x-1">
              <el-icon><Moon /></el-icon>
              <span>深色模式</span>
            </div>
          </el-radio-button>
          <el-radio-button value="system">
            <div class="flex items-center space-x-1">
              <el-icon><Monitor /></el-icon>
              <span>跟随系统</span>
            </div>
          </el-radio-button>
        </el-radio-group>
      </div>

      <!-- 2. 皮肤（主题色） -->
      <div class="flex flex-col space-y-2 pt-2">
        <label class="text-xs font-bold text-gray-700 dark:text-gray-300">皮肤（主题色）</label>
        <div class="flex flex-wrap gap-3">
          <button
            v-for="skin in skins"
            :key="skin.id"
            @click="handleAccentChange(skin.id)"
            class="flex items-center space-x-2 px-3 py-2 rounded-xl border transition-all duration-150"
            :class="[
              accent === skin.id
                ? 'border-accent bg-accent-light shadow-sm'
                : 'border-gray-200 dark:border-[#3c3c3c] hover:border-gray-300 dark:hover:border-[#4c4c4c] bg-white dark:bg-[#252526]'
            ]"
          >
            <span
              class="w-5 h-5 rounded-full border border-black/10 shrink-0"
              :style="{ backgroundColor: skin.primary }"
            ></span>
            <span class="text-sm text-gray-700 dark:text-gray-300">{{ skin.name }}</span>
            <el-icon v-if="accent === skin.id" class="text-accent-text text-sm"><Select /></el-icon>
          </button>
        </div>
      </div>

      <!-- 3. 字体大小 -->
      <div class="flex flex-col space-y-2 pt-2">
        <label class="text-xs font-bold text-gray-700 dark:text-gray-300">字体大小</label>
        <el-radio-group v-model="fontSize" @change="handleFontSizeChange" size="default">
          <el-radio-button value="small">小 (12px)</el-radio-button>
          <el-radio-button value="medium">默认 (14px)</el-radio-button>
          <el-radio-button value="large">大 (16px)</el-radio-button>
          <el-radio-button value="xlarge">超大 (18px)</el-radio-button>
        </el-radio-group>
      </div>

      <!-- 4. 界面缩放 -->
      <div class="flex flex-col space-y-2 pt-2">
        <label class="text-xs font-bold text-gray-700 dark:text-gray-300">界面缩放</label>
        <div class="flex items-center space-x-4">
          <el-select v-model="zoom" @change="handleZoomChange" style="width: 150px">
            <el-option :value="80" label="80%" />
            <el-option :value="90" label="90%" />
            <el-option :value="100" label="100%" />
            <el-option :value="110" label="110%" />
            <el-option :value="125" label="125%" />
            <el-option :value="150" label="150%" />
          </el-select>
          <span class="text-xs text-gray-400 font-mono">当前物理比例: {{ zoom }}%</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { useAppStore } from "../../stores/appStore";
import { SKINS } from "../../config/skins";

const appStore = useAppStore();

const theme = ref(appStore.theme);
const accent = ref(appStore.accent);
const fontSize = ref(appStore.fontSize);
const zoom = ref(appStore.zoom);

// 皮肤预设列表
const skins = SKINS;

// 同步 Store 的最新状态（例如导入配置或恢复默认时）
watch(() => appStore.theme, (newVal) => { theme.value = newVal; });
watch(() => appStore.accent, (newVal) => { accent.value = newVal; });
watch(() => appStore.fontSize, (newVal) => { fontSize.value = newVal; });
watch(() => appStore.zoom, (newVal) => { zoom.value = newVal; });

const handleThemeChange = (val: string | number | boolean): void => {
  appStore.setTheme(val as "light" | "dark" | "system");
};

const handleAccentChange = (skinId: string): void => {
  appStore.setAccent(skinId);
};

const handleFontSizeChange = (val: string | number | boolean): void => {
  appStore.setFontSize(val as "small" | "medium" | "large" | "xlarge");
};

const handleZoomChange = (val: string | number | boolean): void => {
  appStore.setZoom(val as number);
};
</script>
