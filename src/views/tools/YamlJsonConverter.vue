<script setup lang="ts">
import { ref } from "vue";
import { ElMessage } from "element-plus";
import * as yaml from "js-yaml";

type Direction = "yaml2json" | "json2yaml";

const direction = ref<Direction>("yaml2json");
const input = ref("");
const output = ref("");
const errorMsg = ref("");

function convert(): void {
  errorMsg.value = "";
  try {
    if (!input.value.trim()) {
      ElMessage.warning("请输入内容");
      return;
    }
    if (direction.value === "yaml2json") {
      const parsed = yaml.load(input.value);
      output.value = JSON.stringify(parsed, null, 2);
    } else {
      const parsed = JSON.parse(input.value);
      output.value = yaml.dump(parsed, { indent: 2, lineWidth: -1 });
    }
    ElMessage.success("转换成功");
  } catch (e) {
    errorMsg.value = `转换失败：${(e as Error).message}`;
  }
}

function swapDirection(): void {
  direction.value = direction.value === "yaml2json" ? "json2yaml" : "yaml2json";
  // 交换输入输出
  const tmp = input.value;
  input.value = output.value;
  output.value = tmp;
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
      <el-select v-model="direction" size="small" style="width: 180px">
        <el-option label="YAML → JSON" value="yaml2json" />
        <el-option label="JSON → YAML" value="json2yaml" />
      </el-select>
      <el-button type="primary" @click="convert">转换</el-button>
      <el-button @click="swapDirection">交换方向</el-button>
      <el-button @click="clearAll">清空</el-button>
      <el-button :disabled="!output" @click="copyOutput">复制结果</el-button>
    </div>

    <div v-if="errorMsg" class="shrink-0 text-xs text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 rounded px-3 py-2 font-mono">
      {{ errorMsg }}
    </div>

    <div class="flex-1 grid grid-rows-2 gap-3 min-h-0">
      <div class="flex flex-col min-h-0">
        <span class="text-[10px] text-gray-400 font-mono mb-1 shrink-0">
          {{ direction === 'yaml2json' ? 'YAML 输入' : 'JSON 输入' }}
        </span>
        <el-input
          v-model="input"
          type="textarea"
          class="flex-1 h-full"
          :rows="8"
          :placeholder="direction === 'yaml2json' ? '粘贴 YAML 文本...' : '粘贴 JSON 文本...'"
          resize="none"
        />
      </div>
      <div class="flex flex-col min-h-0">
        <span class="text-[10px] text-gray-400 font-mono mb-1 shrink-0">
          {{ direction === 'yaml2json' ? 'JSON 输出' : 'YAML 输出' }}
        </span>
        <el-input
          v-model="output"
          type="textarea"
          class="flex-1 h-full"
          :rows="8"
          readonly
          placeholder="转换结果..."
          resize="none"
        />
      </div>
    </div>
  </div>
</template>
