<script setup lang="ts">
import { ref, onMounted } from "vue";
import { ElMessage } from "element-plus";

// UUID 批量生成工具
const count = ref(5);
const uppercase = ref(false);
const noDash = ref(false);
const results = ref<string[]>([]);

// 生成一批 UUID
function generate(): void {
  const list: string[] = [];
  for (let i = 0; i < count.value; i++) {
    let id: string = crypto.randomUUID();
    if (noDash.value) id = id.replace(/-/g, "");
    if (uppercase.value) id = id.toUpperCase();
    list.push(id);
  }
  results.value = list;
}

async function copyText(text: string, label = "UUID"): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success(`${label}已复制`);
  } catch {
    ElMessage.error("复制失败");
  }
}

function copyAll(): void {
  if (results.value.length === 0) return;
  copyText(results.value.join("\n"), `全部 ${results.value.length} 个 UUID`);
}

onMounted(generate);
</script>

<template>
  <div class="h-full flex flex-col p-5 bg-white dark:bg-[#1e1e1e]">
    <!-- 工具栏 -->
    <div class="flex flex-wrap items-center gap-3 shrink-0 mb-4">
      <span class="text-sm text-gray-600 dark:text-gray-400">数量</span>
      <el-input-number v-model="count" :min="1" :max="100" size="small" controls-position="right" />
      <el-checkbox v-model="uppercase" size="small">大写</el-checkbox>
      <el-checkbox v-model="noDash" size="small">去掉横线</el-checkbox>
      <el-button type="primary" @click="generate">
        <el-icon class="mr-1"><Refresh /></el-icon>生成
      </el-button>
      <el-button :disabled="results.length === 0" @click="copyAll">
        <el-icon class="mr-1"><CopyDocument /></el-icon>复制全部
      </el-button>
    </div>

    <!-- 结果列表 -->
    <div class="flex-1 overflow-y-auto space-y-2">
      <div
        v-for="(id, idx) in results"
        :key="idx"
        class="flex items-center space-x-3 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-[#3c3c3c] bg-gray-50/60 dark:bg-[#252526] hover:border-accent transition-colors group"
      >
        <span class="text-xs text-gray-400 font-mono w-6 shrink-0">{{ idx + 1 }}</span>
        <span class="flex-1 font-mono text-sm text-gray-800 dark:text-gray-200 select-all">{{ id }}</span>
        <el-button size="small" round text type="primary" @click="copyText(id)">复制</el-button>
      </div>
    </div>
  </div>
</template>
