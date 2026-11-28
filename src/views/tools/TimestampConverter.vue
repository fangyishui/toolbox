<script setup lang="ts">
import { ref, computed } from "vue";
import { ElMessage } from "element-plus";

type Direction = "ts2date" | "date2ts";

const direction = ref<Direction>("ts2date");
const tsInput = ref("");
const dateInput = ref("");
const output = ref("");
const errorMsg = ref("");

// 当前时间
const nowTs = computed(() => Math.floor(Date.now() / 1000));
const nowStr = computed(() => new Date().toLocaleString("zh-CN"));

function setNow(): void {
  if (direction.value === "ts2date") {
    tsInput.value = String(nowTs.value);
  }
}

function convert(): void {
  errorMsg.value = "";
  try {
    if (direction.value === "ts2date") {
      const ts = Number(tsInput.value.trim());
      if (!ts || isNaN(ts)) {
        ElMessage.warning("请输入有效的时间戳");
        return;
      }
      // 自动判断秒/毫秒
      const ms = ts > 9999999999 ? ts : ts * 1000;
      const date = new Date(ms);
      output.value = [
        `本地时间：${date.toLocaleString("zh-CN")}`,
        `UTC 时间：${date.toISOString()}`,
        `年份：${date.getFullYear()}`,
        `月份：${date.getMonth() + 1}`,
        `日期：${date.getDate()}`,
        `星期：${["日","一","二","三","四","五","六"][date.getDay()]}`,
        `时：${String(date.getHours()).padStart(2, "0")}`,
        `分：${String(date.getMinutes()).padStart(2, "0")}`,
        `秒：${String(date.getSeconds()).padStart(2, "0")}`,
        `毫秒：${date.getMilliseconds()}`,
        `秒级时间戳：${Math.floor(date.getTime() / 1000)}`,
        `毫秒级时间戳：${date.getTime()}`,
      ].join("\n");
    } else {
      const date = new Date(dateInput.value);
      if (isNaN(date.getTime())) {
        ElMessage.warning("请输入有效的日期时间");
        return;
      }
      output.value = [
        `秒级时间戳：${Math.floor(date.getTime() / 1000)}`,
        `毫秒级时间戳：${date.getTime()}`,
        `ISO 格式：${date.toISOString()}`,
      ].join("\n");
    }
    ElMessage.success("转换成功");
  } catch (e) {
    errorMsg.value = `转换失败：${(e as Error).message}`;
  }
}

async function copyOutput(): Promise<void> {
  if (!output.value) return;
  await navigator.clipboard.writeText(output.value);
  ElMessage.success("已复制到剪贴板");
}
</script>

<template>
  <div class="h-full flex flex-col p-4 space-y-3 bg-white dark:bg-[#1e1e1e]">
    <!-- 当前时间 -->
    <div class="shrink-0 flex items-center space-x-4 px-3 py-2 bg-gray-50 dark:bg-[#252526] rounded-lg border border-gray-200 dark:border-[#3c3c3c] text-xs font-mono">
      <span class="text-gray-400">当前时间</span>
      <span class="text-gray-700 dark:text-gray-300">{{ nowStr }}</span>
      <span class="text-accent-text">|</span>
      <span class="text-accent-text">秒级：{{ nowTs }}</span>
    </div>

    <div class="flex items-center space-x-2 shrink-0">
      <el-select v-model="direction" size="small" style="width: 150px">
        <el-option label="时间戳 → 日期" value="ts2date" />
        <el-option label="日期 → 时间戳" value="date2ts" />
      </el-select>
      <el-button type="primary" @click="convert">转换</el-button>
      <el-button v-if="direction === 'ts2date'" size="small" @click="setNow">当前时间戳</el-button>
      <el-button :disabled="!output" @click="copyOutput">复制结果</el-button>
    </div>

    <div v-if="errorMsg" class="shrink-0 text-xs text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 rounded px-3 py-2 font-mono">
      {{ errorMsg }}
    </div>

    <div class="flex-1 flex flex-col space-y-3 min-h-0">
      <div v-if="direction === 'ts2date'" class="flex flex-col shrink-0">
        <span class="text-[10px] text-gray-400 font-mono mb-1">时间戳（秒或毫秒）</span>
        <el-input
          v-model="tsInput"
          placeholder="例如：1700000000 或 1700000000000"
          class="font-mono"
        />
      </div>
      <div v-else class="flex flex-col shrink-0">
        <span class="text-[10px] text-gray-400 font-mono mb-1">日期时间</span>
        <el-input
          v-model="dateInput"
          placeholder="例如：2024-01-01 12:00:00"
          class="font-mono"
        />
      </div>
      <div class="flex flex-col flex-1 min-h-0">
        <span class="text-[10px] text-gray-400 font-mono mb-1 shrink-0">转换结果</span>
        <el-input
          v-model="output"
          type="textarea"
          class="flex-1 h-full"
          :rows="10"
          readonly
          placeholder="结果..."
          resize="none"
        />
      </div>
    </div>
  </div>
</template>
