<template>
  <div class="w-full h-full flex flex-col justify-center items-center p-8 bg-gray-50 dark:bg-[#1e1e1e] text-gray-800 dark:text-[#cccccc] transition-colors duration-300 relative overflow-hidden select-none">
    <!-- 背景科技网格纹理 -->
    <div class="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none" :style="gridStyle"></div>

    <div class="max-w-xl text-center space-y-6 z-10">
      <!-- 动态发光图标 -->
      <div class="relative inline-flex items-center justify-center p-6 bg-white dark:bg-[#252526] rounded-2xl shadow-xl dark:shadow-2xl border border-gray-100 dark:border-[#3c3c3c] group transition-all duration-500 hover:scale-105">
        <div class="absolute inset-0 bg-accent-light rounded-2xl blur-xl transition-all duration-500"></div>
        <el-icon class="text-6xl text-accent-text animate-pulse"><component :is="activeMenuIcon" /></el-icon>
      </div>

      <!-- 模块标题与路径 -->
      <div class="space-y-2">
        <div class="text-xs font-mono text-accent-text font-bold uppercase tracking-widest">
          {{ parentMenuName || 'DEVELOPER TOOLBOX' }}
        </div>
        <h2 class="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
          {{ activeMenuName || '选择一个工具开始' }}
        </h2>
        <p class="text-sm font-mono text-gray-400 dark:text-gray-500">
          Module ID: <span class="bg-gray-100 dark:bg-[#2d2d30] px-2 py-0.5 rounded border border-gray-200 dark:border-[#3c3c3c]">{{ activeSubMenuId || 'none' }}</span>
        </p>
      </div>

      <!-- 详细状态占位说明 -->
      <div class="bg-white dark:bg-[#252526] p-6 rounded-xl border border-gray-100 dark:border-[#3c3c3c] shadow-lg text-left space-y-4 max-w-lg">
        <div class="flex items-center space-x-2 text-green-500 dark:text-green-400">
          <div class="w-2 h-2 rounded-full bg-green-500 animate-ping"></div>
          <span class="text-xs font-bold uppercase tracking-wider font-mono">架构层已就绪 (Framework Layer OK)</span>
        </div>
        
        <p class="text-sm leading-relaxed text-gray-600 dark:text-gray-400">
          您当前看到的是 <strong>Developer Toolbox</strong> 的框架层工作区。本工具箱采用了先进的配置驱动机制，该二级菜单的所有属性、排序和显隐状态都由本地 <code>menu.json</code> 动态提供。
        </p>
        
        <div class="pt-2 border-t border-gray-100 dark:border-[#3c3c3c] flex justify-between items-center text-xs text-gray-400 font-mono">
          <span>完全离线</span>
          <span>•</span>
          <span>不依赖数据库</span>
          <span>•</span>
          <span>配置驱动</span>
        </div>
      </div>

      <!-- 快捷提示 -->
      <p class="text-xs text-gray-400 dark:text-gray-500">
        提示：您可以通过左下角的 <strong class="text-accent-text">⚙ 系统偏好设置</strong> 实时开启/关闭该菜单，或者调整其排序。
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useAppStore } from "../stores/appStore";
import { MenuItem } from "../types";

const appStore = useAppStore();

const activeSubMenuId = computed(() => appStore.activeSubMenuId);

// 查找当前选中的二级菜单信息
const activeSubMenu = computed(() => {
  for (const m of appStore.menus) {
    if (m.children) {
      const sub = m.children.find((c: MenuItem) => c.id === appStore.activeSubMenuId);
      if (sub) return sub;
    }
  }
  return null;
});

// 查找对应的一级菜单信息
const parentMenu = computed(() => {
  for (const m of appStore.menus) {
    if (m.children) {
      const sub = m.children.find((c: MenuItem) => c.id === appStore.activeSubMenuId);
      if (sub) return m;
    }
  }
  return null;
});

const activeMenuName = computed(() => activeSubMenu.value?.name || "");
const parentMenuName = computed(() => parentMenu.value?.name || "");
const activeMenuIcon = computed(() => activeSubMenu.value?.icon || "Document");

// 网格背景样式
const gridStyle = computed(() => {
  return {
    backgroundImage: `radial-gradient(circle, currentColor 1px, transparent 1px)`,
    backgroundSize: "24px 24px",
  };
});
</script>
