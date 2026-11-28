<script setup lang="ts">
import { ref } from "vue";
import { ElMessage } from "element-plus";

const input = ref("");
const output = ref("");
const errorMsg = ref("");

function format(): void {
  errorMsg.value = "";
  try {
    const parsed = JSON.parse(input.value);
    output.value = JSON.stringify(parsed, null, 2);
    ElMessage.success("格式化成功");
  } catch (e) {
    errorMsg.value = `JSON 解析错误：${(e as Error).message}`;
  }
}

function compress(): void {
  errorMsg.value = "";
  try {
    const parsed = JSON.parse(input.value);
    output.value = JSON.stringify(parsed);
    ElMessage.success("压缩成功");
  } catch (e) {
    errorMsg.value = `JSON 解析错误：${(e as Error).message}`;
  }
}

function validate(): void {
  errorMsg.value = "";
  try {
    JSON.parse(input.value);
    ElMessage.success("JSON 格式正确");
  } catch (e) {
    errorMsg.value = `JSON 格式错误：${(e as Error).message}`;
  }
}

function clearAll(): void {
  input.value = "";
  output.value = "";
  errorMsg.value = "";
}

async function copyOutput(): Promise<void> {
  if (!output.value) return;
  await navigator.clipboard.writeText(output.value);
  ElMessage.success("已复制到剪贴板");
}
</script>

<template>
  <div class="h-full flex flex-col p-4 space-y-3 bg-white dark:bg-[#1e1e1e]">
    <!-- 工具栏 -->
    <div class="flex items-center space-x-2 shrink-0">
      <el-button type="primary" @click="format">格式化</el-button>
      <el-button @click="compress">压缩</el-button>
      <el-button @click="validate">验证</el-button>
      <el-button @click="clearAll">清空</el-button>
      <el-button :disabled="!output" @click="copyOutput">复制结果</el-button>
    </div>

    <!-- 错误提示 -->
    <div v-if="errorMsg" class="shrink-0 text-xs text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 rounded px-3 py-2 font-mono">
      {{ errorMsg }}
    </div>

    <!-- 输入 / 输出区 -->
    <div class="flex-1 grid grid-rows-2 gap-3 min-h-0">
      <div class="flex flex-col min-h-0">
        <span class="text-[10px] text-gray-400 font-mono mb-1 shrink-0">输入</span>
        <el-input
          v-model="input"
          type="textarea"
          class="flex-1 h-full"
          :rows="8"
          placeholder='粘贴 JSON 文本，例如：{"key": "value"}'
          resize="none"
        />
      </div>
      <div class="flex flex-col min-h-0">
        <span class="text-[10px] text-gray-400 font-mono mb-1 shrink-0">输出</span>
        <el-input
          v-model="output"
          type="textarea"
          class="flex-1 h-full"
          :rows="8"
          readonly
          placeholder="格式化或压缩后的结果..."
          resize="none"
        />
      </div>
    </div>
  </div>
</template>
