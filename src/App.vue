<script setup lang="ts">
import { ref, watch } from "vue";
import { useAppStore } from "./stores/appStore";
import LeftRightLayout from "./layouts/LeftRightLayout.vue";
import TopBottomLayout from "./layouts/TopBottomLayout.vue";
import SettingsDialog from "./views/settings/SettingsDialog.vue";

const appStore = useAppStore();
const settingsVisible = ref(false);
// 设置弹窗初始分类（默认外观设置）
const settingsCategory = ref("appearance");

function openSettings(): void {
  settingsCategory.value = "appearance";
  settingsVisible.value = true;
}

function closeSettings(): void {
  settingsVisible.value = false;
}

// 响应「打开设置并定位到指定分类」的请求（如网站导航页直达网站管理）
watch(
  () => appStore.settingsTarget,
  (target) => {
    if (target) {
      settingsCategory.value = target;
      settingsVisible.value = true;
      appStore.settingsTarget = null;
    }
  }
);
</script>

<template>
  <!-- 加载过渡 -->
  <div
    v-if="!appStore.isInitialized"
    class="w-screen h-screen flex items-center justify-center bg-white dark:bg-[#1e1e1e]"
  >
    <div class="flex flex-col items-center space-y-4">
      <div class="w-12 h-12 flex items-center justify-center rounded-xl bg-black dark:bg-white text-white dark:text-black font-black text-xl shadow-lg select-none">
        方
      </div>
      <span class="text-sm text-gray-400 font-mono">初始化中...</span>
    </div>
  </div>

  <!-- 布局：根据偏好动态切换 -->
  <template v-else>
    <LeftRightLayout
      v-if="appStore.layout === 'left-right'"
      @open-settings="openSettings"
    />
    <TopBottomLayout
      v-else
      @open-settings="openSettings"
    />

    <!-- 系统偏好设置弹窗 -->
    <SettingsDialog
      :visible="settingsVisible"
      :initial-category="settingsCategory"
      @close="closeSettings"
    />
  </template>
</template>
