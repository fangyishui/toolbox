<script setup lang="ts">
import { ref } from "vue";
import { ElMessage } from "element-plus";

type Mode = "encode" | "decode";

const mode = ref<Mode>("encode");
const input = ref("");
const output = ref("");
const errorMsg = ref("");

function process(): void {
  errorMsg.value = "";
  try {
    if (!input.value.trim()) {
      ElMessage.warning("请输入文本");
      return;
    }
    if (mode.value === "encode") {
      output.value = btoa(unescape(encodeURIComponent(input.value)));
    } else {
      output.value = decodeURIComponent(escape(atob(input.value.trim())));
    }
    ElMessage.success(mode.value === "encode" ? "编码成功" : "解码成功");
  } catch (e) {
    errorMsg.value = `操作失败：${(e as Error).message}`;
  }
}

function swapMode(): void {
  mode.value = mode.value === "encode" ? "decode" : "encode";
  input.value = output.value;
  output.value = "";
  errorMsg.value = "";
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
    <div class="flex items-center space-x-2 shrink-0">
      <el-select v-model="mode" size="small" style="width: 120px">
        <el-option label="Base64 编码" value="encode" />
        <el-option label="Base64 解码" value="decode" />
      </el-select>
      <el-button type="primary" @click="process">执行</el-button>
      <el-button @click="swapMode">交换模式</el-button>
      <el-button @click="clearAll">清空</el-button>
      <el-button :disabled="!output" @click="copyOutput">复制结果</el-button>
    </div>

    <div v-if="errorMsg" class="shrink-0 text-xs text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 rounded px-3 py-2 font-mono">
      {{ errorMsg }}
    </div>

    <div class="flex-1 grid grid-rows-2 gap-3 min-h-0">
      <div class="flex flex-col min-h-0">
        <span class="text-[10px] text-gray-400 font-mono mb-1 shrink-0">
          {{ mode === 'encode' ? '明文输入' : 'Base64 输入' }}
        </span>
        <el-input
          v-model="input"
          type="textarea"
          class="flex-1 h-full"
          :rows="8"
          :placeholder="mode === 'encode' ? '输入要编码的文本...' : '粘贴 Base64 字符串...'"
          resize="none"
        />
      </div>
      <div class="flex flex-col min-h-0">
        <span class="text-[10px] text-gray-400 font-mono mb-1 shrink-0">
          {{ mode === 'encode' ? 'Base64 输出' : '明文输出' }}
        </span>
        <el-input
          v-model="output"
          type="textarea"
          class="flex-1 h-full"
          :rows="8"
          readonly
          placeholder="结果..."
          resize="none"
        />
      </div>
    </div>
  </div>
</template>
