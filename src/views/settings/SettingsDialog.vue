<script setup lang="ts">
import { ref, watch } from "vue";
import AppearanceSettings from "./AppearanceSettings.vue";
import LayoutSettings from "./LayoutSettings.vue";
import MenuManagement from "./MenuManagement.vue";
import DataManagement from "./DataManagement.vue";
import SiteManager from "./SiteManager.vue";
import AboutSoftware from "./AboutSoftware.vue";

const props = defineProps<{
  visible: boolean;
  initialCategory?: string;
}>();

const emit = defineEmits<{
  close: [];
}>();

interface SettingsCategory {
  key: string;
  label: string;
  icon: string;
}

const categories: SettingsCategory[] = [
  { key: "appearance", label: "外观设置", icon: "Sunny" },
  { key: "layout", label: "布局设置", icon: "Grid" },
  { key: "sites", label: "网站管理", icon: "Connection" },
  { key: "menu", label: "菜单管理", icon: "List" },
  { key: "data", label: "数据管理", icon: "FolderOpened" },
  { key: "about", label: "关于软件", icon: "InfoFilled" },
];

const activeCategory = ref<string>("appearance");

// 打开弹窗时定位到指定分类（外部入口直达，如网站管理）
watch(
  () => props.visible,
  (val) => {
    if (val && props.initialCategory) {
      activeCategory.value = props.initialCategory;
    }
  }
);

function onDialogVisibleChange(val: unknown): void {
  if (!val) emit("close");
}
</script>

<template>
  <el-dialog
    :model-value="visible"
    @update:model-value="onDialogVisibleChange"
    :close-on-click-modal="false"
    :destroy-on-close="false"
    width="90vw"
    top="5vh"
    :show-close="true"
    class="settings-dialog"
  >
    <template #header>
      <div class="flex items-center space-x-2">
        <el-icon class="text-lg"><Setting /></el-icon>
        <span class="text-base font-bold">系统偏好设置</span>
      </div>
    </template>

    <div class="flex h-[70vh] overflow-hidden -mx-6">
      <!-- 左侧分类导航 -->
      <div class="w-48 shrink-0 border-r border-gray-200 dark:border-[#3c3c3c] bg-gray-50/50 dark:bg-[#181818] flex flex-col">
        <div class="px-3 py-4 space-y-1">
          <button
            v-for="cat in categories"
            :key="cat.key"
            @click="activeCategory = cat.key"
            class="w-full flex items-center px-3 py-2 rounded-lg text-sm transition-all duration-150 text-left"
            :class="[
              activeCategory === cat.key
                ? 'bg-accent text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200/50 dark:hover:bg-[#252526] hover:text-gray-900 dark:hover:text-gray-200'
            ]"
          >
            <el-icon class="text-base mr-2.5 shrink-0"><component :is="cat.icon" /></el-icon>
            <span class="truncate">{{ cat.label }}</span>
          </button>
        </div>
      </div>

      <!-- 右侧设置内容 -->
      <div class="flex-1 overflow-y-auto p-8 bg-white dark:bg-[#1e1e1e]">
        <AppearanceSettings v-if="activeCategory === 'appearance'" />
        <LayoutSettings v-else-if="activeCategory === 'layout'" />
        <SiteManager v-else-if="activeCategory === 'sites'" />
        <MenuManagement v-else-if="activeCategory === 'menu'" />
        <DataManagement v-else-if="activeCategory === 'data'" />
        <AboutSoftware v-else-if="activeCategory === 'about'" />
      </div>
    </div>
  </el-dialog>
</template>

<style>
.settings-dialog .el-dialog__body {
  padding: 0;
}
</style>
