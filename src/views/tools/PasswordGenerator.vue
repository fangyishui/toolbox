<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { ElMessage } from "element-plus";

// 密码生成器：加密安全随机数
const length = ref(16);
const useUpper = ref(true);
const useLower = ref(true);
const useDigit = ref(true);
const useSymbol = ref(true);
const excludeAmbiguous = ref(true); // 排除易混淆字符 Il1O0
const password = ref("");
const history = ref<string[]>([]);

const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghijkmnpqrstuvwxyz";
const DIGIT = "23456789";
const SYMBOL = "!@#$%^&*-_=+?";
const AMBIGUOUS_ALL = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  digit: "0123456789",
};

// 当前字符集
const charset = computed(() => {
  let pool = "";
  if (useUpper.value) pool += excludeAmbiguous.value ? UPPER : AMBIGUOUS_ALL.upper;
  if (useLower.value) pool += excludeAmbiguous.value ? LOWER : AMBIGUOUS_ALL.lower;
  if (useDigit.value) pool += excludeAmbiguous.value ? DIGIT : AMBIGUOUS_ALL.digit;
  if (useSymbol.value) pool += SYMBOL;
  return pool;
});

// 简单强度评估
const strength = computed(() => {
  const kinds = [useUpper, useLower, useDigit, useSymbol].filter((v) => v.value).length;
  const score = length.value >= 12 && kinds >= 3 ? 3 : length.value >= 8 && kinds >= 2 ? 2 : 1;
  return [
    { label: "弱", cls: "text-red-500" },
    { label: "中", cls: "text-amber-500" },
    { label: "强", cls: "text-green-500" },
  ][score - 1];
});

// 使用加密安全随机数生成
function generate(): void {
  const pool = charset.value;
  if (!pool) {
    ElMessage.warning("请至少选择一种字符类型");
    return;
  }
  const buf = new Uint32Array(length.value);
  crypto.getRandomValues(buf);
  let pwd = "";
  for (let i = 0; i < length.value; i++) {
    pwd += pool[buf[i] % pool.length];
  }
  password.value = pwd;
  // 保留最近 8 条历史
  history.value = [pwd, ...history.value.filter((h) => h !== pwd)].slice(0, 8);
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success("密码已复制");
  } catch {
    ElMessage.error("复制失败");
  }
}

onMounted(generate);
</script>

<template>
  <div class="h-full flex flex-col p-5 bg-white dark:bg-[#1e1e1e] max-w-2xl mx-auto w-full">
    <!-- 主密码展示 -->
    <div class="shrink-0 rounded-2xl border-2 border-accent bg-accent-light dark:bg-[#252526] p-6 mb-5 text-center">
      <div class="text-2xl font-bold font-mono tracking-wider text-accent-text select-all break-all">
        {{ password }}
      </div>
      <div class="mt-2 text-xs text-gray-500 dark:text-gray-400">
        强度：<span class="font-bold" :class="strength.cls">{{ strength.label }}</span>
        <span class="mx-2">·</span>长度 {{ length }}
      </div>
      <div class="mt-4 flex justify-center space-x-3">
        <el-button type="primary" @click="generate">
          <el-icon class="mr-1"><Refresh /></el-icon>重新生成
        </el-button>
        <el-button @click="copyText(password)">
          <el-icon class="mr-1"><CopyDocument /></el-icon>复制密码
        </el-button>
      </div>
    </div>

    <!-- 选项 -->
    <div class="shrink-0 space-y-4 mb-5">
      <div class="flex items-center space-x-4">
        <span class="text-sm text-gray-600 dark:text-gray-400 w-16 shrink-0">长度</span>
        <el-slider v-model="length" :min="6" :max="64" class="flex-1" @change="generate" />
        <span class="text-sm font-mono text-gray-500 w-8 text-right">{{ length }}</span>
      </div>
      <div class="flex flex-wrap gap-x-6 gap-y-2">
        <el-checkbox v-model="useUpper" @change="generate">大写字母 A-Z</el-checkbox>
        <el-checkbox v-model="useLower" @change="generate">小写字母 a-z</el-checkbox>
        <el-checkbox v-model="useDigit" @change="generate">数字 0-9</el-checkbox>
        <el-checkbox v-model="useSymbol" @change="generate">符号 !@#...</el-checkbox>
        <el-checkbox v-model="excludeAmbiguous" @change="generate">排除易混淆字符 (Il1O0)</el-checkbox>
      </div>
    </div>

    <!-- 历史记录 -->
    <div v-if="history.length > 0" class="flex-1 overflow-y-auto">
      <div class="text-xs font-bold text-gray-500 dark:text-gray-400 mb-2">最近生成</div>
      <div class="space-y-2">
        <div
          v-for="(pwd, idx) in history"
          :key="idx"
          class="flex items-center space-x-3 px-4 py-2 rounded-xl border border-gray-200 dark:border-[#3c3c3c] bg-gray-50/60 dark:bg-[#252526] hover:border-accent transition-colors"
        >
          <span class="flex-1 font-mono text-sm text-gray-700 dark:text-gray-300 select-all truncate">{{ pwd }}</span>
          <el-button size="small" round text type="primary" @click="copyText(pwd)">复制</el-button>
        </div>
      </div>
    </div>
  </div>
</template>
