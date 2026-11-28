<script setup lang="ts">
import { ref, computed } from "vue";
import { ElMessage } from "element-plus";

type Unit = "minute" | "hour" | "day" | "month" | "week";

const unit = ref<Unit>("minute");
const minuteVal = ref(5);
const hourVal = ref(2);
const dayVal = ref(1);
const monthVal = ref(1);
const weekVal = ref(1);

const weekOptions = [
  { label: "星期日", value: 0 },
  { label: "星期一", value: 1 },
  { label: "星期二", value: 2 },
  { label: "星期三", value: 3 },
  { label: "星期四", value: 4 },
  { label: "星期五", value: 5 },
  { label: "星期六", value: 6 },
];

const expression = computed(() => {
  switch (unit.value) {
    case "minute":
      return `*/${minuteVal.value} * * * *`;
    case "hour":
      return `0 */${hourVal.value} * * *`;
    case "day":
      return `0 0 */${dayVal.value} * *`;
    case "month":
      return `0 0 1 */${monthVal.value} *`;
    case "week":
      return `0 0 * * ${weekVal.value}`;
    default:
      return "* * * * *";
  }
});

const description = computed(() => {
  switch (unit.value) {
    case "minute":
      return `每 ${minuteVal.value} 分钟执行一次`;
    case "hour":
      return `每 ${hourVal.value} 小时执行一次（整点）`;
    case "day":
      return `每 ${dayVal.value} 天执行一次（凌晨 0 点）`;
    case "month":
      return `每 ${monthVal.value} 个月执行一次（1 号凌晨 0 点）`;
    case "week":
      return `每${weekOptions.find((w) => w.value === weekVal.value)?.label ?? ""}执行一次（凌晨 0 点）`;
    default:
      return "";
  }
});

const nextRuns = computed(() => {
  const now = new Date();
  const times: string[] = [];
  let cursor = new Date(now);

  for (let i = 0; i < 5; i++) {
    switch (unit.value) {
      case "minute":
        cursor = new Date(cursor.getTime() + minuteVal.value * 60 * 1000);
        break;
      case "hour":
        cursor = new Date(cursor.getTime() + hourVal.value * 3600 * 1000);
        break;
      case "day":
        cursor = new Date(cursor.getTime() + dayVal.value * 86400 * 1000);
        break;
      case "month":
        cursor = new Date(cursor);
        cursor.setMonth(cursor.getMonth() + monthVal.value);
        break;
      case "week": {
        const day = cursor.getDay();
        const diff = (weekVal.value - day + 7) % 7 || 7;
        cursor = new Date(cursor.getTime() + diff * 86400 * 1000);
        break;
      }
    }
    times.push(cursor.toLocaleString("zh-CN"));
  }
  return times;
});

const unitOptions = [
  { label: "每 N 分钟", value: "minute" as Unit },
  { label: "每 N 小时", value: "hour" as Unit },
  { label: "每 N 天", value: "day" as Unit },
  { label: "每 N 个月", value: "month" as Unit },
  { label: "每周某天", value: "week" as Unit },
];

async function copyCron(): Promise<void> {
  await navigator.clipboard.writeText(expression.value);
  ElMessage.success("Cron 表达式已复制");
}
</script>

<template>
  <div class="h-full flex flex-col p-4 space-y-4 bg-white dark:bg-[#1e1e1e]">
    <!-- 生成结果 -->
    <div class="shrink-0 p-4 bg-gray-50 dark:bg-[#252526] rounded-xl border border-gray-200 dark:border-[#3c3c3c] space-y-2">
      <div class="flex items-center justify-between">
        <span class="text-[10px] text-gray-400 font-mono uppercase tracking-wider">Cron 表达式</span>
        <el-button text @click="copyCron">复制</el-button>
      </div>
      <code class="text-2xl font-bold text-accent-text tracking-wider select-all">{{ expression }}</code>
      <div class="text-xs text-gray-500">{{ description }}</div>
    </div>

    <!-- 可视化选择 -->
    <div class="shrink-0 flex items-center space-x-3">
      <span class="text-xs text-gray-500 shrink-0">频率：</span>
      <el-select v-model="unit" size="small" style="width: 140px">
        <el-option v-for="o in unitOptions" :key="o.value" :label="o.label" :value="o.value" />
      </el-select>

      <template v-if="unit === 'week'">
        <el-select v-model="weekVal" size="small" style="width: 120px">
          <el-option v-for="w in weekOptions" :key="w.value" :label="w.label" :value="w.value" />
        </el-select>
      </template>
      <template v-else>
        <span class="text-xs text-gray-500">间隔</span>
        <el-input-number v-model="minuteVal" v-if="unit === 'minute'" :min="1" :max="59" size="small" />
        <el-input-number v-model="hourVal" v-if="unit === 'hour'" :min="1" :max="23" size="small" />
        <el-input-number v-model="dayVal" v-if="unit === 'day'" :min="1" :max="31" size="small" />
        <el-input-number v-model="monthVal" v-if="unit === 'month'" :min="1" :max="12" size="small" />
        <span class="text-xs text-gray-500">{{ unit === 'minute' ? '分钟' : unit === 'hour' ? '小时' : unit === 'day' ? '天' : '个月' }}</span>
      </template>
    </div>

    <!-- 下次执行时间 -->
    <div class="flex-1 flex flex-col min-h-0">
      <span class="text-[10px] text-gray-400 font-mono mb-2 shrink-0">预计下次执行时间</span>
      <div class="flex-1 border border-gray-200 dark:border-[#3c3c3c] rounded-lg divide-y divide-gray-100 dark:divide-[#2d2d2d] overflow-y-auto">
        <div
          v-for="(time, i) in nextRuns"
          :key="i"
          class="px-4 py-2.5 flex items-center space-x-3 text-xs"
        >
          <span class="text-gray-400 font-mono w-6 shrink-0">#{{ i + 1 }}</span>
          <span class="text-gray-700 dark:text-gray-300 font-mono">{{ time }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
