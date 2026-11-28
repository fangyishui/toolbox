<template>
  <div class="w-full h-full flex flex-col bg-white dark:bg-[#1e1e1e] text-gray-800 dark:text-[#cccccc] overflow-hidden select-none">
    <!-- 顶部主导航栏 -->
    <div class="h-16 flex items-center justify-between px-6 bg-gray-100 dark:bg-[#181818] border-b border-gray-200 dark:border-[#2d2d2d] shrink-0 z-20">
      <!-- Logo 与应用标题 -->
      <div class="flex items-center space-x-3">
        <div class="w-9 h-9 flex items-center justify-center rounded-lg bg-black dark:bg-white text-white dark:text-black font-black text-sm shadow-md select-none">
          方
        </div>
        <div class="flex flex-col">
          <span class="text-sm font-bold tracking-tight text-gray-900 dark:text-white">Developer Toolbox</span>
          <span class="text-[9px] text-gray-400 font-mono scale-90 origin-left">开发者工具箱</span>
        </div>
      </div>

      <!-- 一级菜单大 Tab -->
      <div class="flex items-center space-x-2 bg-gray-200/50 dark:bg-[#252526] p-1 rounded-xl border border-gray-300/30 dark:border-[#3c3c3c]/30">
        <button
          v-for="menu in appStore.visibleMenus"
          :key="menu.id"
          @click="onMenuClick(menu.id)"
          class="flex items-center px-5 py-2 rounded-xl text-sm font-semibold transition-all duration-200"
          :class="[
            appStore.activeMenuId === menu.id
              ? 'bg-white dark:bg-[#2d2d30] text-accent-text font-bold shadow-sm'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
          ]"
        >
          <el-icon class="mr-1.5 text-base"><component :is="menu.icon" /></el-icon>
          <span>{{ menu.name }}</span>
        </button>
      </div>

      <!-- 偏好设置按钮 -->
      <div class="flex items-center">
        <button
          @click="$emit('open-settings')"
          class="flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs text-gray-600 dark:text-gray-400 hover:bg-gray-200/50 dark:hover:bg-[#2d2d30] hover:text-gray-800 dark:hover:text-gray-200 transition-all duration-200"
        >
          <el-icon class="text-base animate-spin-slow"><Setting /></el-icon>
          <span class="font-medium">偏好设置</span>
        </button>
      </div>
    </div>

    <!-- 二级菜单子导航条 -->
    <div
      v-if="appStore.currentSubMenus.length > 0"
      class="h-11 flex items-center px-6 bg-gray-50 dark:bg-[#202020] border-b border-gray-200 dark:border-[#2d2d2d] shrink-0 overflow-x-auto z-10"
    >
      <div class="flex items-center space-x-1 py-1">
        <button
          v-for="sub in appStore.currentSubMenus"
          :key="sub.id"
          @click="navigateToTool(sub.id)"
          class="flex items-center px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-150 whitespace-nowrap"
          :class="[
            appStore.activeSubMenuId === sub.id
              ? 'bg-accent text-white font-semibold shadow-sm'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200/50 dark:hover:bg-[#2d2d30] hover:text-gray-900 dark:hover:text-gray-200'
          ]"
        >
          <el-icon class="text-base mr-1.5"><component :is="sub.icon" /></el-icon>
          <span>{{ sub.name }}</span>
        </button>
      </div>
    </div>

    <!-- 下方工作区 -->
    <div class="flex-1 overflow-hidden relative bg-white dark:bg-[#1e1e1e]">
      <router-view />
    </div>
  </div>
</template>

<script setup lang="ts">
import { watch } from "vue";
import { useRouter } from "vue-router";
import { useAppStore } from "../stores/appStore";

defineEmits(["open-settings"]);

const appStore = useAppStore();
const router = useRouter();

// 点击一级菜单：选中 + 自动导航到第一个二级菜单
function onMenuClick(menuId: string): void {
  appStore.selectMenu(menuId);
  if (appStore.activeSubMenuId) {
    navigateToTool(appStore.activeSubMenuId);
  } else {
    const menu = appStore.menus.find((m: MenuItem) => m.id === menuId);
    if (menu?.toolId) {
      router.push(`/tool/${menu.toolId}`);
    }
  }
}

import type { MenuItem } from "../types";

// 查找子菜单项
function findSubMenu(subId: string): MenuItem | undefined {
  for (const m of appStore.menus) {
    if (m.children) {
      const found = m.children.find((c: MenuItem) => c.id === subId);
      if (found) return found;
    }
  }
  return undefined;
}

// 查找子菜单所属的父菜单
function findParentMenu(subId: string): MenuItem | undefined {
  for (const m of appStore.menus) {
    if (m.children) {
      const found = m.children.find((c: MenuItem) => c.id === subId);
      if (found) return m;
    }
  }
  return undefined;
}

// 导航到指定工具
function navigateToTool(subId: string): void {
  if (!subId) return;
  const sub = findSubMenu(subId);
  const parent = findParentMenu(subId);

  if (sub?.url) {
    appStore.selectSubMenu(subId);
    openUrl(sub.url);
    return;
  }

  if (parent?.toolId) {
    appStore.selectSubMenu(subId);
    router.push(`/tool/${parent.toolId}`);
    return;
  }

  appStore.selectSubMenu(subId);
  router.push(`/tool/${subId}`);
}

// 打开外部 URL
async function openUrl(url: string): Promise<void> {
  try {
    const { openUrl: tauriOpen } = await import("@tauri-apps/plugin-opener");
    await tauriOpen(url);
  } catch {
    window.open(url, "_blank");
  }
}

// 初始化后首次导航
watch(
  () => appStore.isInitialized,
  (ready: boolean) => {
    if (ready && appStore.activeSubMenuId) {
      navigateToTool(appStore.activeSubMenuId);
    }
  },
  { immediate: true }
);
</script>

<style scoped>
.animate-spin-slow {
  animation: spin 8s linear infinite;
}
@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
