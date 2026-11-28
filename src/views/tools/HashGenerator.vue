<script setup lang="ts">
import { ref } from "vue";
import { ElMessage } from "element-plus";

type Algo = "MD5" | "SHA-1" | "SHA-256" | "SHA-512";

const input = ref("");
const algorithm = ref<Algo>("SHA-256");
const output = ref("");
const computing = ref(false);

const algorithms: Algo[] = ["MD5", "SHA-1", "SHA-256", "SHA-512"];

// MD5 纯 JS 实现
function md5(str: string): string {
  function rotateLeft(n: number, s: number): number {
    return (n << s) | (n >>> (32 - s));
  }
  function toHex(val: number): string {
    let hex = "";
    for (let i = 0; i < 4; i++) {
      hex += ((val >> (i * 8)) & 0xff).toString(16).padStart(2, "0");
    }
    return hex;
  }

  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    bytes.push(str.charCodeAt(i) & 0xff);
  }

  const msgLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) {
    bytes.push(0);
  }

  for (let i = 0; i < 8; i++) {
    bytes.push((msgLen >>> (i * 8)) & 0xff);
  }

  const T: number[] = [];
  for (let i = 1; i <= 64; i++) {
    T[i] = Math.floor(Math.abs(Math.sin(i)) * 4294967296) >>> 0;
  }

  let a = 0x67452301 >>> 0, b = 0xefcdab89 >>> 0, c = 0x98badcfe >>> 0, d = 0x10325476 >>> 0;

  for (let k = 0; k < bytes.length; k += 64) {
    const M: number[] = [];
    for (let i = 0; i < 16; i++) {
      M[i] =
        (bytes[k + i * 4] |
          (bytes[k + i * 4 + 1] << 8) |
          (bytes[k + i * 4 + 2] << 16) |
          (bytes[k + i * 4 + 3] << 24)) >>>
        0;
    }

    let A = a, B = b, C = c, D = d;
    for (let i = 0; i < 64; i++) {
      let F: number, g: number;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      F = (F + A + T[i + 1] + M[g]) >>> 0;
      A = D; D = C; C = B;
      B = (B + rotateLeft(F, [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21][i])) >>> 0;
    }
    a = (a + A) >>> 0; b = (b + B) >>> 0; c = (c + C) >>> 0; d = (d + D) >>> 0;
  }

  return toHex(a) + toHex(b) + toHex(c) + toHex(d);
}

// SHA 系列（Web Crypto API）
async function shaHash(text: string, algo: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hashBuf = await crypto.subtle.digest(algo, data);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function compute(): Promise<void> {
  if (!input.value) {
    ElMessage.warning("请输入文本");
    return;
  }
  computing.value = true;
  try {
    if (algorithm.value === "MD5") {
      output.value = md5(input.value);
    } else {
      const algoMap: Record<string, string> = {
        "SHA-1": "SHA-1",
        "SHA-256": "SHA-256",
        "SHA-512": "SHA-512",
      };
      output.value = await shaHash(input.value, algoMap[algorithm.value]);
    }
    ElMessage.success(`${algorithm.value} 计算完成`);
  } catch (e) {
    output.value = "";
    ElMessage.error(`计算失败：${(e as Error).message}`);
  } finally {
    computing.value = false;
  }
}

async function copyOutput(): Promise<void> {
  if (!output.value) return;
  await navigator.clipboard.writeText(output.value);
  ElMessage.success("已复制到剪贴板");
}

function clearAll(): void {
  input.value = "";
  output.value = "";
}
</script>

<template>
  <div class="h-full flex flex-col p-4 space-y-3 bg-white dark:bg-[#1e1e1e]">
    <div class="flex items-center space-x-2 shrink-0">
      <el-select v-model="algorithm" size="small" style="width: 130px">
        <el-option v-for="a in algorithms" :key="a" :label="a" :value="a" />
      </el-select>
      <el-button type="primary" :loading="computing" @click="compute">计算哈希</el-button>
      <el-button @click="clearAll">清空</el-button>
      <el-button :disabled="!output" @click="copyOutput">复制结果</el-button>
    </div>

    <div class="flex-1 flex flex-col space-y-3 min-h-0">
      <div class="flex flex-col flex-1 min-h-0">
        <span class="text-[10px] text-gray-400 font-mono mb-1 shrink-0">输入文本</span>
        <el-input
          v-model="input"
          type="textarea"
          class="flex-1 h-full"
          :rows="6"
          placeholder="输入要计算哈希的文本..."
          resize="none"
        />
      </div>
      <div class="flex flex-col shrink-0">
        <span class="text-[10px] text-gray-400 font-mono mb-1">{{ algorithm }} 结果</span>
        <el-input
          v-model="output"
          readonly
          class="font-mono text-xs"
          placeholder="哈希值..."
        >
          <template #suffix v-if="output">
            <span class="text-[10px] text-gray-400 font-mono">{{ output.length }} 字符</span>
          </template>
        </el-input>
      </div>
    </div>
  </div>
</template>
