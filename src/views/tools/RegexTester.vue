<script setup lang="ts">
import { ref, computed } from "vue";
import { ElMessage } from "element-plus";

const pattern = ref("");
const flags = ref("g");
const input = ref("");
const errorMsg = ref("");

interface MatchResult {
  index: number;
  match: string;
  groups: string[];
}

const results = ref<MatchResult[]>([]);
const matchCount = computed(() => results.value.length);

const flagOptions = [
  { label: "g - 全局匹配", value: "g" },
  { label: "i - 忽略大小写", value: "i" },
  { label: "m - 多行模式", value: "m" },
  { label: "s - 点匹配换行", value: "s" },
  { label: "u - Unicode", value: "u" },
];

function test(): void {
  errorMsg.value = "";
  results.value = [];
  try {
    if (!pattern.value.trim()) {
      ElMessage.warning("请输入正则表达式");
      return;
    }
    const re = new RegExp(pattern.value, flags.value);
    const matches: MatchResult[] = [];
    let m: RegExpExecArray | null;
    while ((m = re.exec(input.value)) !== null) {
      matches.push({
        index: m.index,
        match: m[0],
        groups: m.slice(1),
      });
      if (!flags.value.includes("g")) break;
    }
    results.value = matches;
    if (matches.length === 0) {
      ElMessage.info("无匹配结果");
    } else {
      ElMessage.success(`找到 ${matches.length} 处匹配`);
    }
  } catch (e) {
    errorMsg.value = `正则错误：${(e as Error).message}`;
  }
}

</script>

<template>
  <div class="h-full flex flex-col p-4 space-y-3 bg-white dark:bg-[#1e1e1e]">
    <!-- 正则输入 -->
    <div class="flex items-center space-x-2 shrink-0">
      <span class="text-[10px] text-gray-400 font-mono shrink-0">/</span>
      <el-input v-model="pattern" placeholder="正则表达式" class="flex-1 font-mono text-sm" size="small" />
      <span class="text-[10px] text-gray-400 font-mono shrink-0">/</span>
      <el-select v-model="flags" size="small" style="width: 160px" multiple collapse-tags>
        <el-option v-for="f in flagOptions" :key="f.value" :label="f.label" :value="f.value" />
      </el-select>
      <el-button type="primary" @click="test">测试</el-button>
    </div>

    <div v-if="errorMsg" class="shrink-0 text-xs text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 rounded px-3 py-2 font-mono">
      {{ errorMsg }}
    </div>

    <!-- 计数 -->
    <div v-if="results.length > 0" class="shrink-0 text-xs text-gray-500 font-mono">
      匹配 <span class="text-accent-text font-bold">{{ matchCount }}</span> 处
    </div>

    <div class="flex-1 grid grid-rows-[1fr_auto] gap-3 min-h-0">
      <!-- 测试文本 -->
      <div class="flex flex-col min-h-0">
        <span class="text-[10px] text-gray-400 font-mono mb-1 shrink-0">测试文本</span>
        <el-input
          v-model="input"
          type="textarea"
          class="flex-1 h-full"
          :rows="6"
          placeholder="输入要测试的文本..."
          resize="none"
        />
      </div>

      <!-- 匹配结果列表 -->
      <div class="flex flex-col min-h-0 max-h-48 overflow-y-auto border border-gray-200 dark:border-[#3c3c3c] rounded-lg divide-y divide-gray-100 dark:divide-[#2d2d2d]">
        <div v-if="results.length === 0" class="flex-1 flex items-center justify-center text-xs text-gray-400 p-4">
          点击"测试"查看匹配结果
        </div>
        <div
          v-for="(r, i) in results"
          :key="i"
          class="px-3 py-2 text-xs font-mono hover:bg-gray-50 dark:hover:bg-[#252526]"
        >
          <div class="flex items-start space-x-2">
            <span class="text-gray-400 shrink-0">[{{ i }}]</span>
            <span class="text-gray-400 shrink-0">pos={{ r.index }}:</span>
            <span class="text-accent-text font-bold">{{ r.match }}</span>
          </div>
          <div v-if="r.groups.length > 0" class="ml-16 mt-0.5 text-gray-500 flex space-x-3">
            <span v-for="(g, gi) in r.groups" :key="gi">${{ gi + 1 }}: {{ g }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
