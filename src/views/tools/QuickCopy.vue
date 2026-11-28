<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { loadDataFile, saveDataFile } from "../../composables/storage";
import { useAppStore } from "../../stores/appStore";

// ===== 数据模型 =====
// 类别：login 登录信息（网址 + 多组账号密码）/ token 密钥 / text 文本片段
type QuickCategory = "login" | "token" | "text";

// 一组账号密码（登录信息类别可有多组，如一个网站的多个账号）
interface Credential {
  id: string;
  label: string;    // 这组账号的备注名，如「主账号」「管理员」
  account: string;
  password: string;
}

interface QuickItem {
  id: string;
  dirId: string;            // 所属目录（快捷复制菜单的二级项 id），空串 = 未分组
  category: QuickCategory;  // 记录类别，默认 login
  title: string;            // 名称（必填）
  url: string;              // 网址（login 类别）
  note: string;             // 备注
  credentials: Credential[];// 账号密码组（login 类别）
  secret: string;           // 令牌值（token）/ 文本内容（text）
}

// 类别定义：新增类别只需在此追加一条（并在表单/卡片中补充对应分支）
const CATEGORIES: { value: QuickCategory; label: string; icon: string }[] = [
  { value: "login", label: "登录信息", icon: "User" },
  { value: "token", label: "Token / 密钥", icon: "Key" },
  { value: "text", label: "文本片段", icon: "Document" },
];

function categoryLabel(c: QuickCategory): string {
  return CATEGORIES.find((x) => x.value === c)?.label ?? c;
}
function categoryIcon(c: QuickCategory): string {
  return CATEGORIES.find((x) => x.value === c)?.icon ?? "Document";
}

const STORAGE_KEY = "quickcopy";
const ALL_DIR_ID = "qcdir-all"; // 内置「全部」视图

const appStore = useAppStore();
const items = ref<QuickItem[]>([]);
const keyword = ref("");
const dialogVisible = ref(false);
const editingId = ref<string | null>(null);
const revealedIds = ref<Set<string>>(new Set());       // 卡片上密码/令牌明文开关
const detailRevealed = ref<Set<string>>(new Set());    // 详情弹窗内明文开关
const detailItem = ref<QuickItem | null>(null);        // 详情弹窗当前记录
const dirMgmtVisible = ref(false);

// 表单（新增/编辑共用）
const emptyCredential = (): Credential => ({ id: `cred-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, label: "", account: "", password: "" });
const emptyForm = (): QuickItem => ({
  id: "", dirId: "", category: "login", title: "", url: "", note: "", credentials: [emptyCredential()], secret: "",
});
const form = ref<QuickItem>(emptyForm());

// ===== 目录（来自快捷复制一级菜单的二级菜单项） =====
const directories = computed(() => {
  return appStore.getQuickCopyMenu().children!
    .filter((c) => c.id !== ALL_DIR_ID && c.enabled)
    .sort((a, b) => a.order - b.order);
});

// 当前选中的目录（二级菜单）
const activeDirId = computed(() => appStore.activeSubMenuId);
const isAllView = computed(() => {
  return activeDirId.value === ALL_DIR_ID || !directories.value.some((d) => d.id === activeDirId.value);
});
const activeDirName = computed(() => {
  if (isAllView.value) return "全部";
  return directories.value.find((d) => d.id === activeDirId.value)?.name ?? "全部";
});

function dirName(dirId: string): string {
  return directories.value.find((d) => d.id === dirId)?.name ?? "";
}

// 搜索 + 目录过滤
const filteredItems = computed(() => {
  let list = items.value;
  if (!isAllView.value) list = list.filter((it) => it.dirId === activeDirId.value);
  const kw = keyword.value.trim().toLowerCase();
  if (kw) {
    list = list.filter((it) =>
      [it.title, it.url, it.note, it.secret, ...it.credentials.flatMap((c) => [c.label, c.account])]
        .some((f) => f && f.toLowerCase().includes(kw))
    );
  }
  return list;
});

// ===== 持久化（含旧数据迁移：单账号密码平铺 → credentials 数组） =====
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function migrateItem(raw: any): QuickItem {
  if (Array.isArray(raw.credentials)) return raw as QuickItem;
  const credentials: Credential[] = [];
  if (raw.account || raw.password) {
    credentials.push({ id: `cred-${raw.id}`, label: "", account: raw.account ?? "", password: raw.password ?? "" });
  }
  return {
    id: raw.id, dirId: raw.dirId ?? "", category: "login",
    title: raw.title ?? "", url: raw.url ?? "", note: raw.note ?? "",
    credentials, secret: "",
  };
}

async function loadItems(): Promise<void> {
  try {
    const raw = await loadDataFile(STORAGE_KEY);
    if (raw) items.value = (JSON.parse(raw) as unknown[]).map(migrateItem);
  } catch {
    console.warn("快捷复制数据解析失败");
  }
}

async function persist(): Promise<void> {
  await saveDataFile(STORAGE_KEY, JSON.stringify(items.value));
}

onMounted(loadItems);

// ===== 复制 =====
async function copyText(text: string, label: string): Promise<void> {
  if (!text) {
    ElMessage.warning(`${label}为空`);
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success(`${label}已复制`);
  } catch {
    ElMessage.error("复制失败");
  }
}

// 复制一组账号密码组合
function copyCredential(cred: Credential): void {
  if (!cred.account && !cred.password) {
    ElMessage.warning("该组账号密码为空");
    return;
  }
  copyText(`账号：${cred.account}\n密码：${cred.password}`, "账号密码");
}

// ===== 明文切换 =====
function toggleReveal(set: Set<string>, id: string): Set<string> {
  const next = new Set(set);
  if (next.has(id)) next.delete(id); else next.add(id);
  return next;
}
function mask(value: string, revealed: boolean): string {
  return revealed ? value : "••••••••";
}

// ===== 新增 / 编辑 / 删除 =====
function openAdd(): void {
  editingId.value = null;
  form.value = emptyForm();
  if (!isAllView.value) form.value.dirId = activeDirId.value; // 目录视图下新增默认归入当前目录
  dialogVisible.value = true;
}

function openEdit(item: QuickItem): void {
  editingId.value = item.id;
  form.value = JSON.parse(JSON.stringify(item));
  if (form.value.credentials.length === 0) form.value.credentials = [emptyCredential()];
  dialogVisible.value = true;
}

async function saveForm(): Promise<void> {
  if (!form.value.title.trim()) {
    ElMessage.warning("请填写名称");
    return;
  }
  // 清理全空的账号密码组
  form.value.credentials = form.value.credentials.filter((c) => c.label || c.account || c.password);
  if (editingId.value) {
    const idx = items.value.findIndex((it) => it.id === editingId.value);
    if (idx !== -1) items.value[idx] = { ...form.value };
  } else {
    items.value.unshift({ ...form.value, id: `qc-${Date.now()}` });
  }
  await persist();
  dialogVisible.value = false;
  ElMessage.success(editingId.value ? "已保存修改" : "已添加记录");
}

async function removeItem(item: QuickItem): Promise<void> {
  try {
    await ElMessageBox.confirm(`确定删除「${item.title}」？`, "删除记录", { type: "warning" });
  } catch {
    return;
  }
  items.value = items.value.filter((it) => it.id !== item.id);
  await persist();
  ElMessage.success("已删除");
}

// ===== 表单内账号密码组操作 =====
function addCredential(): void {
  form.value.credentials.push(emptyCredential());
}
function removeCredential(idx: number): void {
  form.value.credentials.splice(idx, 1);
  if (form.value.credentials.length === 0) form.value.credentials.push(emptyCredential());
}
// 上下移动排序
function moveCredential(idx: number, dir: -1 | 1): void {
  const swap = idx + dir;
  if (swap < 0 || swap >= form.value.credentials.length) return;
  const list = form.value.credentials;
  [list[idx], list[swap]] = [list[swap], list[idx]];
}

// ===== 详情弹窗 =====
function openDetail(item: QuickItem): void {
  detailItem.value = item;
  detailRevealed.value = new Set();
}

// 从详情弹窗跳转到编辑
function editFromDetail(): void {
  if (!detailItem.value) return;
  const item = detailItem.value;
  detailItem.value = null;
  openEdit(item);
}

// ===== 目录管理 =====
async function onAddDir(): Promise<void> {
  try {
    const { value } = await ElMessageBox.prompt("请输入目录名称", "新增目录", {
      confirmButtonText: "创建",
      cancelButtonText: "取消",
      inputPlaceholder: "例如：后端服务 / 前端平台 / App",
      inputValidator: (v: string) => (v && v.trim() ? true : "名称不能为空"),
    });
    const id = await appStore.addQcDir(value);
    if (id) ElMessage.success("目录已创建，已出现在左侧二级菜单");
  } catch { /* 用户取消 */ }
}

async function onRenameDir(dirId: string, oldName: string): Promise<void> {
  try {
    const { value } = await ElMessageBox.prompt("请输入新名称", "重命名目录", {
      confirmButtonText: "保存",
      cancelButtonText: "取消",
      inputValue: oldName,
      inputValidator: (v: string) => (v && v.trim() ? true : "名称不能为空"),
    });
    if (await appStore.renameQcDir(dirId, value)) ElMessage.success("目录已重命名");
  } catch { /* 用户取消 */ }
}

async function onRemoveDir(dirId: string, name: string): Promise<void> {
  const count = items.value.filter((it) => it.dirId === dirId).length;
  try {
    await ElMessageBox.confirm(
      count > 0
        ? `目录「${name}」下有 ${count} 条记录，删除目录后这些记录将移至「全部 / 未分组」，确定删除？`
        : `确定删除目录「${name}」？`,
      "删除目录",
      { type: "warning" }
    );
  } catch {
    return;
  }
  if (await appStore.removeQcDir(dirId)) {
    items.value.forEach((it) => { if (it.dirId === dirId) it.dirId = ""; }); // 记录移至未分组，不丢数据
    await persist();
    ElMessage.success("目录已删除");
  }
}
</script>

<template>
  <div class="h-full flex flex-col p-5 bg-white dark:bg-[#1e1e1e]">
    <!-- 顶部工具栏 -->
    <div class="flex items-center space-x-3 shrink-0 mb-4">
      <el-input
        v-model="keyword"
        placeholder="搜索名称 / 账号 / 网址 / 备注..."
        clearable
        class="max-w-xs"
      >
        <template #prefix><el-icon><Search /></el-icon></template>
      </el-input>
      <span class="text-xs text-gray-400 font-mono">{{ activeDirName }} · {{ filteredItems.length }} 条</span>
      <div class="flex-1"></div>
      <el-button @click="dirMgmtVisible = true">
        <el-icon class="mr-1"><FolderAdd /></el-icon>目录管理
      </el-button>
      <el-button type="primary" @click="openAdd">
        <el-icon class="mr-1"><Plus /></el-icon>新增记录
      </el-button>
    </div>

    <!-- 空状态 -->
    <div v-if="filteredItems.length === 0" class="flex-1 flex flex-col items-center justify-center text-gray-400 space-y-3">
      <el-icon class="text-5xl"><CopyDocument /></el-icon>
      <p class="text-sm">
        {{ items.length === 0 ? "暂无记录，点击右上角「新增记录」添加登录信息、Token、文本片段等" : "当前目录 / 搜索条件下没有记录" }}
      </p>
    </div>

    <!-- 记录卡片列表 -->
    <div v-else class="flex-1 overflow-y-auto -mx-1 px-1">
      <div class="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-4 pb-4">
        <div
          v-for="item in filteredItems"
          :key="item.id"
          class="rounded-2xl border border-gray-200 dark:border-[#3c3c3c] bg-gray-50/60 dark:bg-[#252526] p-4 hover:border-accent hover:shadow-lg transition-all duration-200 flex flex-col"
        >
          <!-- 标题行：图标 + 名称 + 类别徽标 + 目录徽标 + 操作 -->
          <div class="flex items-center justify-between mb-3">
            <div class="flex items-center space-x-2 min-w-0">
              <span class="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg bg-accent text-white">
                <el-icon class="text-sm"><component :is="categoryIcon(item.category)" /></el-icon>
              </span>
              <span class="text-base font-bold text-gray-800 dark:text-gray-100 truncate">{{ item.title }}</span>
              <span class="shrink-0 text-[10px] px-1.5 py-0.5 rounded-md bg-accent-light text-accent-text font-medium">
                {{ categoryLabel(item.category) }}
              </span>
              <span
                v-if="isAllView"
                class="shrink-0 text-[10px] px-1.5 py-0.5 rounded-md bg-gray-200/70 dark:bg-[#2d2d30] text-gray-500 dark:text-gray-400 font-medium"
              >
                {{ dirName(item.dirId) || "未分组" }}
              </span>
            </div>
            <div class="flex items-center shrink-0">
              <el-button text size="small" @click="openEdit(item)"><el-icon><Edit /></el-icon></el-button>
              <el-button text size="small" type="danger" @click="removeItem(item)"><el-icon><Delete /></el-icon></el-button>
            </div>
          </div>

          <!-- ===== 登录信息：网址 + 账号密码组预览 ===== -->
          <template v-if="item.category === 'login'">
            <div
              class="group flex items-center space-x-2 mb-1.5 px-2 py-1.5 -mx-2 rounded-lg transition-colors"
              :class="item.url ? 'cursor-pointer hover:bg-accent-light/60 dark:hover:bg-[#2d2d30]' : 'opacity-50'"
              @click="copyText(item.url, '网址')"
            >
              <span class="w-10 shrink-0 text-xs text-gray-400">网址</span>
              <span class="flex-1 min-w-0 truncate text-sm font-mono text-gray-700 dark:text-gray-300 select-all">{{ item.url || "-" }}</span>
              <el-icon v-if="item.url" class="text-gray-300 group-hover:text-accent-text transition-colors"><CopyDocument /></el-icon>
            </div>

            <!-- 账号密码组：最多预览 2 组 -->
            <div
              v-for="cred in item.credentials.slice(0, 2)"
              :key="cred.id"
              class="mb-1.5 px-2 py-1.5 -mx-2 rounded-lg border border-gray-100 dark:border-[#2d2d2d]"
            >
              <div v-if="cred.label" class="text-[10px] text-accent-text font-medium mb-0.5">{{ cred.label }}</div>
              <div
                class="group flex items-center space-x-2 rounded transition-colors"
                :class="cred.account ? 'cursor-pointer hover:bg-accent-light/60 dark:hover:bg-[#2d2d30]' : ''"
                @click="copyText(cred.account, '账号')"
              >
                <span class="w-10 shrink-0 text-xs text-gray-400">账号</span>
                <span class="flex-1 min-w-0 truncate text-sm font-mono text-gray-700 dark:text-gray-300 select-all">{{ cred.account || "-" }}</span>
                <el-icon v-if="cred.account" class="text-gray-300 group-hover:text-accent-text transition-colors"><CopyDocument /></el-icon>
              </div>
              <div
                class="group flex items-center space-x-2 mt-0.5 rounded transition-colors"
                :class="cred.password ? 'cursor-pointer hover:bg-accent-light/60 dark:hover:bg-[#2d2d30]' : ''"
                @click="copyText(cred.password, '密码')"
              >
                <span class="w-10 shrink-0 text-xs text-gray-400">密码</span>
                <span class="flex-1 min-w-0 truncate text-sm font-mono text-gray-700 dark:text-gray-300 select-all">
                  {{ cred.password ? mask(cred.password, revealedIds.has(cred.id)) : "-" }}
                </span>
                <el-icon
                  v-if="cred.password"
                  class="text-gray-300 hover:text-accent-text transition-colors"
                  @click.stop="revealedIds = toggleReveal(revealedIds, cred.id)"
                >
                  <component :is="revealedIds.has(cred.id) ? 'Hide' : 'View'" />
                </el-icon>
                <el-icon v-if="cred.password" class="text-gray-300 group-hover:text-accent-text transition-colors"><CopyDocument /></el-icon>
              </div>
            </div>
            <div v-if="item.credentials.length === 0" class="text-xs text-gray-400 mb-1.5 px-2">暂无账号密码</div>

            <!-- 备注 -->
            <div v-if="item.note" class="text-xs text-gray-400 truncate mt-1 mb-2" :title="item.note">备注：{{ item.note }}</div>
            <div v-else class="mb-2"></div>

            <!-- 查看全部详情 -->
            <el-button class="w-full mt-auto" round @click="openDetail(item)">
              <el-icon class="mr-1"><View /></el-icon>
              查看全部（{{ item.credentials.length }} 组账号）
            </el-button>
          </template>

          <!-- ===== Token / 密钥 ===== -->
          <template v-else-if="item.category === 'token'">
            <div
              class="group flex items-center space-x-2 mb-1.5 px-2 py-1.5 -mx-2 rounded-lg transition-colors"
              :class="item.secret ? 'cursor-pointer hover:bg-accent-light/60 dark:hover:bg-[#2d2d30]' : 'opacity-50'"
              @click="copyText(item.secret, 'Token')"
            >
              <span class="w-10 shrink-0 text-xs text-gray-400">令牌</span>
              <span class="flex-1 min-w-0 truncate text-sm font-mono text-gray-700 dark:text-gray-300 select-all">
                {{ item.secret ? mask(item.secret, revealedIds.has(item.id)) : "-" }}
              </span>
              <el-icon
                v-if="item.secret"
                class="text-gray-300 hover:text-accent-text transition-colors"
                @click.stop="revealedIds = toggleReveal(revealedIds, item.id)"
              >
                <component :is="revealedIds.has(item.id) ? 'Hide' : 'View'" />
              </el-icon>
              <el-icon v-if="item.secret" class="text-gray-300 group-hover:text-accent-text transition-colors"><CopyDocument /></el-icon>
            </div>
            <div v-if="item.note" class="text-xs text-gray-400 truncate mt-1 mb-2" :title="item.note">备注：{{ item.note }}</div>
            <div v-else class="mb-2"></div>
            <el-button class="w-full mt-auto" round :disabled="!item.secret" @click="copyText(item.secret, 'Token')">
              <el-icon class="mr-1"><CopyDocument /></el-icon>复制 Token
            </el-button>
          </template>

          <!-- ===== 文本片段 ===== -->
          <template v-else>
            <div
              class="group mb-1.5 px-2 py-1.5 -mx-2 rounded-lg transition-colors"
              :class="item.secret ? 'cursor-pointer hover:bg-accent-light/60 dark:hover:bg-[#2d2d30]' : 'opacity-50'"
              @click="copyText(item.secret, '文本')"
            >
              <p class="text-sm text-gray-700 dark:text-gray-300 line-clamp-3 whitespace-pre-wrap break-all select-all">{{ item.secret || "-" }}</p>
            </div>
            <div v-if="item.note" class="text-xs text-gray-400 truncate mt-1 mb-2" :title="item.note">备注：{{ item.note }}</div>
            <div v-else class="mb-2"></div>
            <el-button class="w-full mt-auto" round :disabled="!item.secret" @click="copyText(item.secret, '文本')">
              <el-icon class="mr-1"><CopyDocument /></el-icon>复制全文
            </el-button>
          </template>
        </div>
      </div>
    </div>

    <!-- 新增 / 编辑对话框 -->
    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑记录' : '新增记录'" width="560px" top="6vh">
      <el-form label-position="top" size="default">
        <div class="flex space-x-3">
          <el-form-item label="类别" class="w-40 shrink-0">
            <el-select v-model="form.category" class="w-full">
              <el-option v-for="c in CATEGORIES" :key="c.value" :label="c.label" :value="c.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="名称（必填）" class="flex-1">
            <el-input v-model="form.title" placeholder="例如：公司 VPN / GitHub Token" />
          </el-form-item>
        </div>
        <el-form-item label="所属目录">
          <el-select v-model="form.dirId" placeholder="选择目录（可在左侧二级菜单切换）" class="w-full">
            <el-option label="未分组" value="" />
            <el-option v-for="d in directories" :key="d.id" :label="d.name" :value="d.id" />
          </el-select>
        </el-form-item>

        <!-- 登录信息：网址 + 多组账号密码 -->
        <template v-if="form.category === 'login'">
          <el-form-item label="网址">
            <el-input v-model="form.url" placeholder="https://..." />
          </el-form-item>
          <el-form-item>
            <template #label>
              <div class="flex items-center justify-between w-full">
                <span>账号密码（可添加多组，如一个网站的多个账号）</span>
                <el-button size="small" text type="primary" @click="addCredential">
                  <el-icon class="mr-0.5"><Plus /></el-icon>添加一组
                </el-button>
              </div>
            </template>
            <div class="w-full space-y-2">
              <div
                v-for="(cred, idx) in form.credentials"
                :key="cred.id"
                class="p-3 rounded-xl border border-gray-200 dark:border-[#3c3c3c] bg-gray-50/60 dark:bg-[#252526]"
              >
                <div class="flex items-center space-x-2 mb-2">
                  <el-input v-model="cred.label" placeholder="组备注（可选，如：主账号 / 管理员）" size="small" class="flex-1" />
                  <!-- 上下排序 + 删除 -->
                  <el-button text size="small" :disabled="idx === 0" @click="moveCredential(idx, -1)"><el-icon><ArrowUp /></el-icon></el-button>
                  <el-button text size="small" :disabled="idx === form.credentials.length - 1" @click="moveCredential(idx, 1)"><el-icon><ArrowDown /></el-icon></el-button>
                  <el-button text size="small" type="danger" @click="removeCredential(idx)"><el-icon><Delete /></el-icon></el-button>
                </div>
                <div class="flex space-x-2">
                  <el-input v-model="cred.account" placeholder="账号" size="default" class="flex-1" />
                  <el-input v-model="cred.password" placeholder="密码" size="default" show-password class="flex-1" />
                </div>
              </div>
            </div>
          </el-form-item>
        </template>

        <!-- Token / 密钥 -->
        <el-form-item v-else-if="form.category === 'token'" label="Token / 密钥">
          <el-input v-model="form.secret" type="textarea" :rows="3" placeholder="粘贴 Token / API Key / 密钥内容" class="font-mono" />
        </el-form-item>

        <!-- 文本片段 -->
        <el-form-item v-else label="文本内容">
          <el-input v-model="form.secret" type="textarea" :rows="5" placeholder="要保存的文本内容" class="font-mono" />
        </el-form-item>

        <el-form-item label="备注">
          <el-input v-model="form.note" type="textarea" :rows="2" placeholder="其他需要记住的信息" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveForm">保存</el-button>
      </template>
    </el-dialog>

    <!-- 登录信息详情弹窗：查看全部账号密码组 -->
    <el-dialog :model-value="!!detailItem" @update:model-value="detailItem = null" :title="detailItem?.title" width="520px">
      <div v-if="detailItem" class="space-y-3">
        <!-- 网址行 -->
        <div
          v-if="detailItem.url"
          class="group flex items-center space-x-2 px-3 py-2 rounded-xl bg-gray-50 dark:bg-[#252526] cursor-pointer hover:bg-accent-light/60 dark:hover:bg-[#2d2d30] transition-colors"
          @click="copyText(detailItem.url, '网址')"
        >
          <span class="w-10 shrink-0 text-xs text-gray-400">网址</span>
          <span class="flex-1 min-w-0 truncate text-sm font-mono text-gray-700 dark:text-gray-300 select-all">{{ detailItem.url }}</span>
          <el-icon class="text-gray-300 group-hover:text-accent-text"><CopyDocument /></el-icon>
        </div>

        <!-- 全部账号密码组 -->
        <div
          v-for="cred in detailItem.credentials"
          :key="cred.id"
          class="p-3 rounded-xl border border-gray-200 dark:border-[#3c3c3c] space-y-1"
        >
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-accent-text">{{ cred.label || "账号" }}</span>
            <el-button size="small" text type="primary" @click="copyCredential(cred)">
              <el-icon class="mr-0.5"><CopyDocument /></el-icon>复制账号+密码
            </el-button>
          </div>
          <div
            class="group flex items-center space-x-2 px-2 py-1.5 rounded-lg cursor-pointer hover:bg-accent-light/60 dark:hover:bg-[#2d2d30] transition-colors"
            @click="copyText(cred.account, '账号')"
          >
            <span class="w-10 shrink-0 text-xs text-gray-400">账号</span>
            <span class="flex-1 min-w-0 truncate text-sm font-mono text-gray-700 dark:text-gray-300 select-all">{{ cred.account || "-" }}</span>
            <el-icon class="text-gray-300 group-hover:text-accent-text"><CopyDocument /></el-icon>
          </div>
          <div
            class="group flex items-center space-x-2 px-2 py-1.5 rounded-lg cursor-pointer hover:bg-accent-light/60 dark:hover:bg-[#2d2d30] transition-colors"
            @click="copyText(cred.password, '密码')"
          >
            <span class="w-10 shrink-0 text-xs text-gray-400">密码</span>
            <span class="flex-1 min-w-0 truncate text-sm font-mono text-gray-700 dark:text-gray-300 select-all">
              {{ cred.password ? mask(cred.password, detailRevealed.has(cred.id)) : "-" }}
            </span>
            <el-icon
              v-if="cred.password"
              class="text-gray-300 hover:text-accent-text"
              @click.stop="detailRevealed = toggleReveal(detailRevealed, cred.id)"
            >
              <component :is="detailRevealed.has(cred.id) ? 'Hide' : 'View'" />
            </el-icon>
            <el-icon v-if="cred.password" class="text-gray-300 group-hover:text-accent-text"><CopyDocument /></el-icon>
          </div>
        </div>
        <div v-if="detailItem.credentials.length === 0" class="text-center py-6 text-xs text-gray-400">暂无账号密码</div>

        <div v-if="detailItem.note" class="text-xs text-gray-400 px-1">备注：{{ detailItem.note }}</div>
      </div>
      <template #footer>
        <el-button @click="detailItem = null">关闭</el-button>
        <el-button type="primary" @click="editFromDetail">编辑</el-button>
      </template>
    </el-dialog>

    <!-- 目录管理对话框 -->
    <el-dialog v-model="dirMgmtVisible" title="目录管理" width="440px">
      <div class="space-y-2">
        <p class="text-xs text-gray-500 dark:text-gray-400 mb-3">
          目录即左侧二级菜单，删除目录不会删除记录（记录移至未分组）。目录排序可在 设置 → 菜单管理 中调整。
        </p>
        <div
          v-for="d in directories"
          :key="d.id"
          class="flex items-center justify-between p-2.5 rounded-xl border border-gray-200 dark:border-[#3c3c3c] bg-gray-50 dark:bg-[#252526]"
        >
          <div class="flex items-center space-x-2 min-w-0">
            <el-icon class="text-accent-text shrink-0"><FolderOpened /></el-icon>
            <span class="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{{ d.name }}</span>
            <span class="text-[10px] text-gray-400 font-mono shrink-0">
              {{ items.filter((it) => it.dirId === d.id).length }} 条
            </span>
          </div>
          <div class="flex items-center shrink-0">
            <el-button text size="small" @click="onRenameDir(d.id, d.name)"><el-icon><Edit /></el-icon></el-button>
            <el-button text size="small" type="danger" @click="onRemoveDir(d.id, d.name)"><el-icon><Delete /></el-icon></el-button>
          </div>
        </div>
        <div v-if="directories.length === 0" class="text-center py-6 text-xs text-gray-400">
          暂无自定义目录
        </div>
      </div>
      <template #footer>
        <el-button type="primary" plain @click="onAddDir">
          <el-icon class="mr-1"><Plus /></el-icon>新增目录
        </el-button>
        <el-button @click="dirMgmtVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>
