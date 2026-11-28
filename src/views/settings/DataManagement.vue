<script setup lang="ts">
import { ref, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { useAppStore } from "../../stores/appStore";
import { loadDataFile, saveDataFile } from "../../composables/storage";

const appStore = useAppStore();

const importText = ref<string>("");
const importDialogVisible = ref<boolean>(false);
const exportDialogVisible = ref<boolean>(false);

// ===== 配置方案（多份完整配置快照，随时切换恢复） =====
interface ConfigProfile {
  id: string;
  name: string;
  savedAt: number;
  data: string; // 导出格式的完整 JSON 字符串（含 config/menus/quickcopy）
}

const profiles = ref<ConfigProfile[]>([]);

async function loadProfiles(): Promise<void> {
  try {
    const raw = await loadDataFile("profiles");
    if (raw) profiles.value = JSON.parse(raw);
  } catch { /* 数据缺失或损坏时保持空 */ }
}

async function persistProfiles(): Promise<void> {
  await saveDataFile("profiles", JSON.stringify(profiles.value));
}

onMounted(loadProfiles);

// 把当前完整状态保存为一个方案
async function saveAsProfile(): Promise<void> {
  let name = "";
  try {
    const { value } = await ElMessageBox.prompt("请输入方案名称", "保存当前为方案", {
      confirmButtonText: "保存",
      cancelButtonText: "取消",
      inputPlaceholder: "例如：工作机方案 / 精简模式",
      inputValidator: (v: string) => (v && v.trim() ? true : "名称不能为空"),
    });
    name = value.trim();
  } catch { return; }
  const data = await appStore.exportConfigData();
  profiles.value.unshift({ id: `profile-${Date.now()}`, name, savedAt: Date.now(), data });
  await persistProfiles();
  ElMessage.success(`方案「${name}」已保存`);
}

// 恢复到指定方案
async function restoreProfile(p: ConfigProfile): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `将恢复到方案「${p.name}」保存时的完整状态，当前配置会被覆盖，是否继续？`,
      "恢复方案",
      { confirmButtonText: "恢复", cancelButtonText: "取消", type: "warning" }
    );
  } catch { return; }
  const ok = await appStore.importConfigData(p.data);
  if (ok) ElMessage.success(`已恢复到方案「${p.name}」`);
  else ElMessage.error("方案数据损坏，恢复失败");
}

// 删除方案（不影响当前配置）
async function removeProfile(p: ConfigProfile): Promise<void> {
  try {
    await ElMessageBox.confirm(`确定删除方案「${p.name}」？删除后不可恢复。`, "删除方案", { type: "warning" });
  } catch { return; }
  profiles.value = profiles.value.filter((x) => x.id !== p.id);
  await persistProfiles();
  ElMessage.success("已删除");
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// 导出配置（含菜单、快捷复制记录）
async function exportConfig(): Promise<void> {
  const data = await appStore.exportConfigData();
  exportDialogVisible.value = true;
  // 下一帧填充文本（因为 el-dialog 是 lazy 的）
  requestAnimationFrame(() => {
    importText.value = data;
  });
}

function copyToClipboard(): void {
  navigator.clipboard.writeText(importText.value).then(() => {
    ElMessage.success("已复制到剪贴板");
  }).catch(() => {
    ElMessage.warning("复制失败，请手动选择并复制");
  });
}

function downloadConfigFile(): void {
  const blob = new Blob([importText.value], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "developer-toolbox-config.json";
  a.click();
  URL.revokeObjectURL(url);
  ElMessage.success("配置文件已下载");
}

// 导入配置
function openImportDialog(): void {
  importText.value = "";
  importDialogVisible.value = true;
}

async function doImport(): Promise<void> {
  if (!importText.value.trim()) {
    ElMessage.warning("请粘贴配置内容");
    return;
  }
  try {
    await ElMessageBox.confirm(
      "导入配置将覆盖当前的系统设置和菜单配置，是否继续？",
      "确认导入",
      { confirmButtonText: "确认导入", cancelButtonText: "取消", type: "warning" }
    );
  } catch {
    return; // 用户取消
  }

  const success = await appStore.importConfigData(importText.value);
  if (success) {
    ElMessage.success("配置导入成功，已实时生效");
    importDialogVisible.value = false;
  } else {
    ElMessage.error("配置格式错误，导入失败");
  }
}

// 危险操作：恢复默认配置
async function resetDefaultConfig(): Promise<void> {
  try {
    await ElMessageBox.confirm(
      "将恢复所有系统设置为默认值（主题、布局、字体、缩放）。此操作不可撤销，是否继续？",
      "重置系统配置",
      { confirmButtonText: "确认重置", cancelButtonText: "取消", type: "warning" }
    );
  } catch {
    return;
  }
  await appStore.resetDefaultConfig();
  ElMessage.success("系统配置已恢复默认值");
}

// 危险操作：重置菜单
async function resetMenuConfig(): Promise<void> {
  try {
    await ElMessageBox.confirm(
      "将恢复所有菜单至默认排列（含排序、显示/隐藏、启用/禁用）。此操作不可撤销，是否继续？",
      "重置菜单排序",
      { confirmButtonText: "确认重置", cancelButtonText: "取消", type: "warning" }
    );
  } catch {
    return;
  }
  await appStore.resetDefaultMenus();
  ElMessage.success("菜单已恢复默认排列");
}

// 打开配置目录
function openConfigDir(): void {
  appStore.openConfigDirectory();
  ElMessage.success("正在打开配置目录...");
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h3 class="text-base font-semibold leading-6 text-gray-900 dark:text-white">数据管理</h3>
      <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">管理本地配置数据，包括导入、导出、重置等操作。</p>
    </div>

    <div class="space-y-3 pt-2 border-t border-gray-100 dark:border-[#2d2d2d]">
      <!-- 配置导出 -->
      <div class="flex items-center justify-between p-4 rounded-lg bg-gray-50 dark:bg-[#252526] border border-gray-200 dark:border-[#3c3c3c]">
        <div>
          <div class="text-sm font-medium text-gray-800 dark:text-gray-200">配置导出</div>
          <div class="text-xs text-gray-500 dark:text-gray-400 mt-0.5">将系统设置、菜单（含网站导航/目录）、快捷复制记录导出为 JSON 文件</div>
        </div>
        <el-button @click="exportConfig">
          <el-icon class="mr-1"><Download /></el-icon>
          导出
        </el-button>
      </div>

      <!-- 配置导入 -->
      <div class="flex items-center justify-between p-4 rounded-lg bg-gray-50 dark:bg-[#252526] border border-gray-200 dark:border-[#3c3c3c]">
        <div>
          <div class="text-sm font-medium text-gray-800 dark:text-gray-200">配置导入</div>
          <div class="text-xs text-gray-500 dark:text-gray-400 mt-0.5">从 JSON 文件或剪贴板导入配置</div>
        </div>
        <el-button @click="openImportDialog">
          <el-icon class="mr-1"><Upload /></el-icon>
          导入
        </el-button>
      </div>

      <!-- 配置方案（多份快照） -->
      <div class="p-4 rounded-lg bg-gray-50 dark:bg-[#252526] border border-gray-200 dark:border-[#3c3c3c]">
        <div class="flex items-center justify-between">
          <div>
            <div class="text-sm font-medium text-gray-800 dark:text-gray-200">配置方案</div>
            <div class="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              把当前完整状态（外观/菜单/网站/快捷复制记录）保存为方案，随时一键恢复
            </div>
          </div>
          <el-button type="primary" @click="saveAsProfile">
            <el-icon class="mr-1"><Plus /></el-icon>
            保存当前为方案
          </el-button>
        </div>

        <div v-if="profiles.length > 0" class="mt-3 space-y-2">
          <div
            v-for="p in profiles"
            :key="p.id"
            class="flex items-center justify-between px-3 py-2.5 rounded-xl border border-gray-200 dark:border-[#3c3c3c] bg-white dark:bg-[#1e1e1e]"
          >
            <div class="flex items-center space-x-3 min-w-0">
              <el-icon class="text-accent-text shrink-0"><Collection /></el-icon>
              <div class="min-w-0">
                <div class="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{{ p.name }}</div>
                <div class="text-[10px] text-gray-400 font-mono">保存于 {{ formatTime(p.savedAt) }}</div>
              </div>
            </div>
            <div class="flex items-center space-x-1 shrink-0">
              <el-button size="small" type="primary" plain @click="restoreProfile(p)">恢复</el-button>
              <el-button size="small" text type="danger" @click="removeProfile(p)"><el-icon><Delete /></el-icon></el-button>
            </div>
          </div>
        </div>
        <div v-else class="mt-3 text-center py-4 text-xs text-gray-400 border border-dashed border-gray-200 dark:border-[#3c3c3c] rounded-xl">
          暂无方案，点击右上「保存当前为方案」创建第一个
        </div>
      </div>

      <!-- 打开配置目录 -->
      <div class="flex items-center justify-between p-4 rounded-lg bg-gray-50 dark:bg-[#252526] border border-gray-200 dark:border-[#3c3c3c]">
        <div>
          <div class="text-sm font-medium text-gray-800 dark:text-gray-200">打开配置目录</div>
          <div class="text-xs text-gray-500 dark:text-gray-400 mt-0.5">在文件管理器中查看配置文件</div>
        </div>
        <el-button @click="openConfigDir">
          <el-icon class="mr-1"><FolderOpened /></el-icon>
          打开
        </el-button>
      </div>

      <!-- 分隔线 -->
      <div class="border-t border-gray-100 dark:border-[#2d2d2d] pt-3">
        <p class="text-xs font-bold text-red-500 dark:text-red-400 mb-3">⚠ 危险操作区域</p>

        <!-- 重置系统配置 -->
        <div class="flex items-center justify-between p-4 rounded-lg bg-red-50/30 dark:bg-red-900/5 border border-red-100 dark:border-red-900/20 mb-3">
          <div>
            <div class="text-sm font-medium text-gray-800 dark:text-gray-200">恢复默认配置</div>
            <div class="text-xs text-gray-500 dark:text-gray-400 mt-0.5">重置主题、布局、字体、缩放为默认值</div>
          </div>
          <el-button type="danger" plain @click="resetDefaultConfig">
            <el-icon class="mr-1"><Refresh /></el-icon>
            重置
          </el-button>
        </div>

        <!-- 重置菜单 -->
        <div class="flex items-center justify-between p-4 rounded-lg bg-red-50/30 dark:bg-red-900/5 border border-red-100 dark:border-red-900/20">
          <div>
            <div class="text-sm font-medium text-gray-800 dark:text-gray-200">重置菜单排序</div>
            <div class="text-xs text-gray-500 dark:text-gray-400 mt-0.5">恢复全部菜单至默认排列及默认显隐状态</div>
          </div>
          <el-button type="danger" plain @click="resetMenuConfig">
            <el-icon class="mr-1"><Refresh /></el-icon>
            重置
          </el-button>
        </div>
      </div>
    </div>

    <!-- 导出预览对话框 -->
    <el-dialog v-model="exportDialogVisible" title="配置导出" width="700px" :destroy-on-close="false">
      <div class="space-y-3">
        <p class="text-xs text-gray-500">完整的配置 JSON 数据，可复制并保存：</p>
        <el-input
          v-model="importText"
          type="textarea"
          :rows="16"
          readonly
          class="font-mono text-xs"
        />
      </div>
      <template #footer>
        <el-button @click="copyToClipboard" type="primary" size="small">
          复制到剪贴板
        </el-button>
        <el-button @click="downloadConfigFile" size="small">
          下载文件
        </el-button>
        <el-button @click="exportDialogVisible = false" size="small">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 导入对话框 -->
    <el-dialog v-model="importDialogVisible" title="配置导入" width="700px" :destroy-on-close="false">
      <div class="space-y-3">
        <p class="text-xs text-gray-500">请粘贴配置文件内容到下方：</p>
        <el-input
          v-model="importText"
          type="textarea"
          :rows="16"
          placeholder="在此粘贴 JSON 配置内容..."
          class="font-mono text-xs"
        />
      </div>
      <template #footer>
        <el-button @click="doImport" type="primary" size="small">确认导入</el-button>
        <el-button @click="importDialogVisible = false" size="small">取消</el-button>
      </template>
    </el-dialog>
  </div>
</template>
