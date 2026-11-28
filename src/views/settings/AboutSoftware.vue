<script setup lang="ts">
import { useAppStore } from "../../stores/appStore";

const appStore = useAppStore();
</script>

<template>
  <div class="space-y-6">
    <div>
      <h3 class="text-base font-semibold leading-6 text-gray-900 dark:text-white">关于软件</h3>
      <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">Developer Toolbox — 完全离线的本地开发者工具箱。</p>
    </div>

    <div class="pt-2 border-t border-gray-100 dark:border-[#2d2d2d]">
      <!-- 应用图标 + 名称 -->
      <div class="flex items-center space-x-4 mb-8 p-4 bg-gray-50 dark:bg-[#252526] rounded-xl border border-gray-200 dark:border-[#3c3c3c]">
        <div class="w-14 h-14 flex items-center justify-center rounded-xl bg-black dark:bg-white text-white dark:text-black font-black text-2xl shadow-lg shrink-0 select-none">
          方
        </div>
        <div>
          <div class="text-lg font-bold text-gray-900 dark:text-white">{{ appStore.appInfo?.name || 'Developer Toolbox' }}</div>
          <div class="text-xs text-gray-500 dark:text-gray-400">{{ appStore.appInfo?.appNameZh || '开发者工具箱' }}</div>
        </div>
      </div>

      <!-- 信息列表 -->
      <div class="space-y-0.5">
        <div
          v-for="row in [
            { label: '软件名称', value: appStore.appInfo?.name },
            { label: '版本号', value: appStore.appInfo?.version },
            { label: '构建时间', value: appStore.appInfo?.buildTime },
            { label: '当前平台', value: appStore.appInfo?.platform },
            { label: 'Tauri 版本', value: appStore.appInfo?.tauriVersion },
            { label: 'Rust 版本', value: appStore.appInfo?.rustVersion },
            { label: 'Vue 版本', value: appStore.appInfo?.vueVersion },
            { label: '作者', value: appStore.appInfo?.author },
          ]"
          :key="row.label"
          class="flex justify-between items-center py-2.5 px-4 rounded-lg even:bg-gray-50/50 dark:even:bg-[#252526]/50"
        >
          <span class="text-xs text-gray-500 dark:text-gray-400 font-mono">{{ row.label }}</span>
          <span class="text-xs font-medium text-gray-800 dark:text-gray-200">{{ row.value || '-' }}</span>
        </div>

        <!-- 离线说明 -->
        <div class="flex justify-between items-center py-2.5 px-4 rounded-lg bg-green-50 dark:bg-green-900/10 border border-green-100 dark:border-green-900/30 mt-4">
          <span class="text-xs text-gray-500 dark:text-gray-400 font-mono">运行模式</span>
          <span class="text-xs font-bold text-green-600 dark:text-green-400 flex items-center space-x-1">
            <span class="w-1.5 h-1.5 rounded-full bg-green-500"></span>
            <span>完全离线</span>
          </span>
        </div>
      </div>

      <div class="mt-6 p-4 rounded-lg bg-accent-light dark:bg-[#252526] border border-accent dark:border-[#3c3c3c]">
        <p class="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
          {{ appStore.appInfo?.description || '完全离线的本地开发者实用工具箱，无网络依赖，保护数据安全。' }}
        </p>
      </div>
    </div>
  </div>
</template>
