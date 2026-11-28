<script setup lang="ts">
import { computed } from "vue";
import { ElMessage } from "element-plus";
import { useAppStore } from "../../stores/appStore";
import type { MenuItem } from "../../types";

const appStore = useAppStore();

// 当前选中的分类（二级菜单 ID）
const activeCategoryId = computed(() => appStore.activeSubMenuId);

// 当前分类菜单项
const category = computed<MenuItem | undefined>(() => {
  const siteNav = appStore.menus.find((m: MenuItem) => m.id === "site-nav");
  if (!siteNav?.children) return undefined;
  return siteNav.children.find((c: MenuItem) => c.id === activeCategoryId.value);
});

// 当前分类下的网站列表
const sites = computed<MenuItem[]>(() => {
  if (!category.value?.children) return [];
  return [...category.value.children]
    .filter((c: MenuItem) => c.enabled && c.visible)
    .sort((a: MenuItem, b: MenuItem) => a.order - b.order);
});

async function openSite(url: string | undefined): Promise<void> {
  if (!url) return;
  try {
    const { openUrl: tauriOpen } = await import("@tauri-apps/plugin-opener");
    await tauriOpen(url);
  } catch {
    window.open(url, "_blank");
  }
  ElMessage.success("正在打开网站...");
}
</script>

<template>
  <div class="h-full overflow-y-auto p-8 bg-white dark:bg-[#1e1e1e]">
    <!-- 标题 + 管理入口 -->
    <div class="mb-8 flex items-start justify-between">
      <div>
        <h2 class="text-xl font-bold text-gray-900 dark:text-white">
          {{ category ? category.name : '网站导航' }}
        </h2>
        <p class="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
          点击卡片在浏览器中打开网站，左侧二级菜单可切换分类。
        </p>
      </div>
      <el-button @click="appStore.openSettingsAt('sites')">
        <el-icon class="mr-1"><Setting /></el-icon>管理网站
      </el-button>
    </div>

    <!-- 网站卡片网格：固定 3 列 -->
    <div v-if="sites.length > 0" class="grid grid-cols-3 gap-5">
      <div
        v-for="site in sites"
        :key="site.id"
        class="flex flex-col items-center rounded-2xl border-2 border-gray-200 dark:border-[#3c3c3c] bg-white dark:bg-[#252526] hover:border-accent hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 overflow-hidden"
      >
        <!-- 卡片上部：图标 + 信息 -->
        <div class="flex flex-col items-center p-6 pb-4 flex-1 w-full">
          <div class="w-14 h-14 flex items-center justify-center rounded-2xl bg-accent text-white shadow-lg mb-3">
            <el-icon class="text-2xl"><component :is="site.icon" /></el-icon>
          </div>
          <span class="text-base font-bold text-gray-800 dark:text-gray-200 text-center">{{ site.name }}</span>
          <span v-if="site.url" class="mt-1.5 text-xs text-gray-400 font-mono truncate max-w-full text-center">
            {{ site.url.replace(/^https?:\/\//, '') }}
          </span>
        </div>

        <!-- 卡片下部：访问按钮 -->
        <div class="w-full px-4 pb-4">
          <button
            @click="openSite(site.url)"
            class="w-full py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors duration-200 shadow-sm"
          >
            访问
          </button>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="flex flex-col items-center justify-center py-24 text-gray-400">
      <el-icon class="text-6xl mb-4"><Connection /></el-icon>
      <p class="text-base font-medium">
        {{ category ? `「${category.name}」分类下暂无网站` : '请选择一个分类' }}
      </p>
      <p class="text-sm mt-1">请前往 系统偏好设置 → 网站管理 添加</p>
    </div>
  </div>
</template>
