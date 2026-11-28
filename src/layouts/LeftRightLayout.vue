<template>
  <div class="w-full h-full flex bg-white dark:bg-[#1e1e1e] text-gray-800 dark:text-[#cccccc] overflow-hidden select-none">
    <!-- 最左侧：一级导航窄栏 (VSCode 风格) -->
    <div class="w-[72px] flex flex-col justify-between items-center bg-gray-100 dark:bg-[#181818] border-r border-gray-200 dark:border-[#2d2d2d] py-4 shrink-0 z-20">
      <div class="flex flex-col items-center space-y-4 w-full">
        <!-- Logo：黑底白字「方」 -->
        <div class="w-11 h-11 flex items-center justify-center rounded-2xl bg-black dark:bg-white text-white dark:text-black font-black text-xl shadow-lg mb-2 select-none">
          方
        </div>

        <!-- 一级菜单列表 -->
        <div class="flex flex-col space-y-2 w-full px-2">
          <button
            v-for="menu in appStore.visibleMenus"
            :key="menu.id"
            @click="onMenuClick(menu.id)"
            class="w-full aspect-square flex flex-col items-center justify-center rounded-2xl transition-all duration-200 relative group"
            :class="[
              appStore.activeMenuId === menu.id
                ? 'bg-accent-light dark:bg-[#2d2d30] text-accent-text font-bold shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-200/50 dark:hover:bg-[#252526] hover:text-gray-800 dark:hover:text-gray-200'
            ]"
          >
            <el-icon class="text-xl mb-1"><component :is="menu.icon" /></el-icon>
            <span class="text-[11px] font-semibold truncate w-full text-center">{{ menu.name }}</span>

            <!-- 悬浮提示 Tooltip -->
            <div class="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity duration-200 whitespace-nowrap z-50">
              {{ menu.name }}
            </div>
          </button>
        </div>
      </div>

      <!-- 底部固定设置按钮 -->
      <div class="w-full px-2">
        <button
          @click="$emit('open-settings')"
          class="w-full aspect-square flex flex-col items-center justify-center rounded-2xl text-gray-500 dark:text-gray-400 hover:bg-gray-200/50 dark:hover:bg-[#2d2d30] hover:text-gray-800 dark:hover:text-gray-200 transition-all duration-200 relative group"
        >
          <el-icon class="text-xl animate-spin-slow"><Setting /></el-icon>
          <span class="text-[11px] font-semibold mt-1">设置</span>

          <!-- 悬浮提示 -->
          <div class="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity duration-200 whitespace-nowrap z-50">
            系统偏好设置
          </div>
        </button>
      </div>
    </div>

    <!-- 中间：二级菜单宽栏 (可拖动调整宽度) -->
    <div
      v-if="appStore.currentSubMenus.length > 0"
      class="flex flex-col bg-gray-50/50 dark:bg-[#252526] border-r border-gray-200 dark:border-[#2d2d2d] shrink-0 z-10 relative"
      :style="{ width: submenuWidth + 'px' }"
    >
      <!-- 右边缘拖动把手 -->
      <div
        @mousedown="onResizeStart"
        class="absolute top-0 -right-0.5 w-1.5 h-full cursor-col-resize hover:bg-accent-light transition-colors z-50"
        title="拖动调整面板宽度"
      ></div>
      <!-- 当前分类标题 -->
      <div class="h-14 flex items-center px-4 border-b border-gray-200 dark:border-[#2d2d2d]">
        <span class="text-sm font-bold tracking-wide text-gray-700 dark:text-gray-300 uppercase font-mono">
          {{ currentMenuName }}
        </span>
      </div>

      <!-- 二级菜单列表 -->
      <div class="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        <button
          v-for="sub in appStore.currentSubMenus"
          :key="sub.id"
          @click="navigateToTool(sub.id)"
          class="w-full flex items-center px-3.5 py-3 rounded-xl text-sm font-medium transition-all duration-150 text-left"
          :class="[
            appStore.activeSubMenuId === sub.id
              ? 'bg-accent text-white font-semibold shadow-md'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-[#2d2d30] hover:text-gray-900 dark:hover:text-gray-200'
          ]"
        >
          <el-icon class="text-lg mr-3 shrink-0"><component :is="sub.icon" /></el-icon>
          <span class="truncate">{{ sub.name }}</span>
        </button>
      </div>
    </div>

    <!-- 右侧：工作区 -->
    <div class="flex-1 h-full flex flex-col overflow-hidden relative bg-white dark:bg-[#1e1e1e]">
      <!-- 面包屑/顶部状态条 -->
      <div class="h-14 flex items-center justify-between px-6 border-b border-gray-200 dark:border-[#2d2d2d] shrink-0 bg-white dark:bg-[#1e1e1e] z-10">
        <div class="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400 font-mono">
          <span>{{ currentMenuName }}</span>
          <span v-if="currentSubMenuName">/</span>
          <span class="text-gray-800 dark:text-white font-medium" v-if="currentSubMenuName">{{ currentSubMenuName }}</span>
        </div>
        <div class="text-[10px] text-gray-400 font-mono bg-gray-100 dark:bg-[#2d2d30] px-2 py-0.5 rounded border border-gray-200 dark:border-[#3c3c3c]">
          OFFLINE MODE
        </div>
      </div>

      <!-- 主工作视图 -->
      <div class="flex-1 w-full overflow-hidden relative">
        <router-view />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from "vue";
import { useRouter } from "vue-router";
import { useAppStore } from "../stores/appStore";
import { useResizable } from "../composables/useResizable";
import type { MenuItem } from "../types";

defineEmits(["open-settings"]);

const appStore = useAppStore();
const router = useRouter();

// 可拖动分隔栏：二级菜单面板宽度
const { width: submenuWidth, onMouseDown: onResizeStart } = useResizable(
  "panel-submenu-width",
  224,  // 默认 224px (w-56)
  160,  // 最小
  480,  // 最大
);

// 当前激活的一级和二级菜单名称
const currentMenuName = computed(() => {
  const menu = appStore.menus.find((m: MenuItem) => m.id === appStore.activeMenuId);
  return menu ? menu.name : "";
});

const currentSubMenuName = computed(() => {
  const menu = appStore.menus.find((m: MenuItem) => m.id === appStore.activeMenuId);
  if (!menu || !menu.children) return "";
  const sub = menu.children.find((c: MenuItem) => c.id === appStore.activeSubMenuId);
  return sub ? sub.name : "";
});

// 点击一级菜单：有二级菜单则导航到第一个，否则直接导航到工具页
function onMenuClick(menuId: string): void {
  appStore.selectMenu(menuId);
  if (appStore.activeSubMenuId) {
    navigateToTool(appStore.activeSubMenuId);
  } else {
    // 无可见二级菜单，使用菜单自身的 toolId（如网站导航）
    const menu = appStore.menus.find((m: MenuItem) => m.id === menuId);
    if (menu?.toolId) {
      router.push(`/tool/${menu.toolId}`);
    }
  }
}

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

  // 外部链接：用系统浏览器打开
  if (sub?.url) {
    appStore.selectSubMenu(subId);
    openUrl(sub.url);
    return;
  }

  // 父菜单带 toolId（如网站导航）→ 统一导航到父菜单的工具页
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
