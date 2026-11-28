<script setup lang="ts">
import { ref, computed } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { useAppStore } from "../../stores/appStore";
import type { MenuItem } from "../../types";

const appStore = useAppStore();

// 图标选项
const iconOptions = [
  "Cpu", "Picture", "SetUp", "Connection", "Platform", "Link", "Monitor",
  "ChatLineSquare", "Reading", "Box", "Search", "Grid", "Document",
  "Key", "Clock", "Calendar", "Setting", "FolderOpened", "Brush", "Operation",
];

// ===== 分类管理 =====
function getSiteMenu(): MenuItem {
  let menu = appStore.menus.find((m: MenuItem) => m.id === "site-nav");
  if (!menu) {
    menu = {
      id: "site-nav", name: "网站导航", icon: "Connection", order: 1,
      visible: true, enabled: true, toolId: "site-nav", children: [],
    };
    appStore.menus.unshift(menu);
  }
  if (!menu.children) menu.children = [];
  return menu;
}

const categories = computed(() => {
  return [...getSiteMenu().children!]
    .filter((c: MenuItem) => c.enabled)
    .sort((a: MenuItem, b: MenuItem) => a.order - b.order);
});

const selectedCatId = ref<string>("");

// 分类表单
const catDialogVisible = ref(false);
const editingCatId = ref<string | null>(null);
const catForm = ref({ name: "", icon: "Cpu" });

function openAddCategory(): void {
  editingCatId.value = null;
  catForm.value = { name: "", icon: "Cpu" };
  catDialogVisible.value = true;
}

function openEditCategory(cat: MenuItem): void {
  editingCatId.value = cat.id;
  catForm.value = { name: cat.name, icon: cat.icon };
  catDialogVisible.value = true;
}

function saveCategory(): void {
  if (!catForm.value.name.trim()) { ElMessage.warning("请输入分类名称"); return; }
  const menu = getSiteMenu();
  if (editingCatId.value) {
    const cat = menu.children!.find((c: MenuItem) => c.id === editingCatId.value);
    if (cat) { cat.name = catForm.value.name; cat.icon = catForm.value.icon; }
    ElMessage.success("分类已更新");
  } else {
    const maxOrder = menu.children!.reduce((m: number, c: MenuItem) => Math.max(m, c.order), 0);
    menu.children!.push({
      id: `cat-${Date.now()}`, name: catForm.value.name, icon: catForm.value.icon,
      order: maxOrder + 1, visible: true, enabled: true, children: [],
    });
    ElMessage.success("分类已添加");
  }
  appStore.saveMenusToLocal();
  catDialogVisible.value = false;
}

async function deleteCategory(cat: MenuItem): Promise<void> {
  try {
    await ElMessageBox.confirm(`删除分类「${cat.name}」及其下所有网站？`, "确认", { type: "warning" });
  } catch { return; }
  const menu = getSiteMenu();
  menu.children = menu.children!.filter((c: MenuItem) => c.id !== cat.id);
  menu.children!.forEach((c: MenuItem, i: number) => { c.order = i + 1; });
  if (selectedCatId.value === cat.id) selectedCatId.value = "";
  appStore.saveMenusToLocal();
  ElMessage.success("已删除");
}

// 分类上下移动排序
function onCatMove(catId: string, dir: -1 | 1): void {
  const list = categories.value;
  const idx = list.findIndex((c: MenuItem) => c.id === catId);
  const swapIdx = idx + dir;
  if (idx === -1 || swapIdx < 0 || swapIdx >= list.length) return;
  [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
  list.forEach((c: MenuItem, i: number) => { c.order = i + 1; });
  getSiteMenu().children = list;
  appStore.saveMenusToLocal();
}

// ===== 网站管理（当前分类下） =====
const currentCat = computed(() => {
  return getSiteMenu().children!.find((c: MenuItem) => c.id === selectedCatId.value);
});

const sites = computed(() => {
  if (!currentCat.value?.children) return [];
  return [...currentCat.value.children].sort((a: MenuItem, b: MenuItem) => a.order - b.order);
});

function selectCategory(catId: string): void {
  selectedCatId.value = catId;
}

const siteDialogVisible = ref(false);
const editingSiteId = ref<string | null>(null);
const siteForm = ref({ name: "", url: "", icon: "Link" });

function openAddSite(): void {
  editingSiteId.value = null;
  siteForm.value = { name: "", url: "", icon: "Link" };
  siteDialogVisible.value = true;
}

function openEditSite(site: MenuItem): void {
  editingSiteId.value = site.id;
  siteForm.value = { name: site.name, url: site.url ?? "", icon: site.icon };
  siteDialogVisible.value = true;
}

function saveSite(): void {
  if (!siteForm.value.name.trim() || !siteForm.value.url.trim()) {
    ElMessage.warning("名称和 URL 不能为空"); return;
  }
  const cat = currentCat.value;
  if (!cat) return;
  if (!cat.children) cat.children = [];

  if (editingSiteId.value) {
    const s = cat.children.find((c: MenuItem) => c.id === editingSiteId.value);
    if (s) { s.name = siteForm.value.name; s.url = siteForm.value.url; s.icon = siteForm.value.icon; }
    ElMessage.success("网站已更新");
  } else {
    const maxOrder = cat.children.reduce((m: number, c: MenuItem) => Math.max(m, c.order), 0);
    cat.children.push({
      id: `site-${Date.now()}`, name: siteForm.value.name, icon: siteForm.value.icon,
      order: maxOrder + 1, visible: true, enabled: true, url: siteForm.value.url,
    });
    ElMessage.success("网站已添加");
  }
  appStore.saveMenusToLocal();
  siteDialogVisible.value = false;
}

async function deleteSite(site: MenuItem): Promise<void> {
  try {
    await ElMessageBox.confirm(`删除「${site.name}」？`, "确认", { type: "warning" });
  } catch { return; }
  const cat = currentCat.value;
  if (!cat?.children) return;
  cat.children = cat.children.filter((c: MenuItem) => c.id !== site.id);
  cat.children.forEach((c: MenuItem, i: number) => { c.order = i + 1; });
  appStore.saveMenusToLocal();
  ElMessage.success("已删除");
}

// 网站上下移动排序
function onSiteMove(siteId: string, dir: -1 | 1): void {
  const cat = currentCat.value;
  if (!cat?.children) return;
  const list = [...cat.children].sort((a: MenuItem, b: MenuItem) => a.order - b.order);
  const idx = list.findIndex((c: MenuItem) => c.id === siteId);
  const swapIdx = idx + dir;
  if (idx === -1 || swapIdx < 0 || swapIdx >= list.length) return;
  [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
  list.forEach((c: MenuItem, i: number) => { c.order = i + 1; });
  cat.children = list;
  appStore.saveMenusToLocal();
}

// ===== 网站跨分类移动 =====
// 可移动到的目标分类（排除当前分类）
const moveTargetCats = computed(() => {
  return categories.value.filter((c: MenuItem) => c.id !== selectedCatId.value);
});

function onMoveSite(site: MenuItem, val: unknown): void {
  const targetCatId = String(val || "");
  const source = currentCat.value;
  const target = getSiteMenu().children!.find((c: MenuItem) => c.id === targetCatId);
  if (!source?.children || !target) return;
  source.children = source.children.filter((c: MenuItem) => c.id !== site.id);
  source.children.forEach((c: MenuItem, i: number) => { c.order = i + 1; });
  if (!target.children) target.children = [];
  const maxOrder = target.children.reduce((m: number, c: MenuItem) => Math.max(m, c.order), 0);
  target.children.push({ ...site, order: maxOrder + 1 });
  appStore.saveMenusToLocal();
  ElMessage.success(`已移动到「${target.name}」`);
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h3 class="text-base font-semibold text-gray-900 dark:text-white">网站管理</h3>
      <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">管理分类及每个分类下的网站书签。点击左侧箭头调整顺序。</p>
    </div>

    <div class="pt-2 border-t border-gray-100 dark:border-[#2d2d2d]">
      <!-- ====== 分类列表 ====== -->
      <div class="flex items-center justify-between mb-3">
        <span class="text-sm font-semibold text-gray-700 dark:text-gray-300">分类</span>
        <el-button type="primary" @click="openAddCategory">
          <el-icon class="mr-1"><Plus /></el-icon>添加分类
        </el-button>
      </div>

      <div class="space-y-2 mb-6">
        <div
          v-for="(cat, idx) in categories"
          :key="cat.id"
          @click="selectCategory(cat.id)"
          class="flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all"
          :class="[
            selectedCatId === cat.id
              ? 'border-accent bg-accent-light dark:bg-[#252526]'
              : 'border-gray-200 dark:border-[#3c3c3c] bg-gray-50 dark:bg-[#252526] hover:border-accent'
          ]"
        >
          <div class="flex items-center space-x-3">
            <div class="flex flex-col">
              <el-button text size="small" :disabled="idx === 0" @click.stop="onCatMove(cat.id, -1)" class="!h-4 !min-h-0 !p-0.5">
                <el-icon><ArrowUp /></el-icon>
              </el-button>
              <el-button text size="small" :disabled="idx === categories.length - 1" @click.stop="onCatMove(cat.id, 1)" class="!h-4 !min-h-0 !p-0.5 !ml-0">
                <el-icon><ArrowDown /></el-icon>
              </el-button>
            </div>
            <div class="w-8 h-8 flex items-center justify-center rounded-lg bg-accent text-white">
              <el-icon class="text-sm"><component :is="cat.icon" /></el-icon>
            </div>
            <span class="text-sm font-medium text-gray-800 dark:text-gray-200">{{ cat.name }}</span>
            <span class="text-[10px] text-gray-400 font-mono">{{ cat.children?.length ?? 0 }} 个网站</span>
          </div>
          <div class="flex items-center space-x-1">
            <el-button size="default" text @click.stop="openEditCategory(cat)"><el-icon><Edit /></el-icon></el-button>
            <el-button size="default" text type="danger" @click.stop="deleteCategory(cat)"><el-icon><Delete /></el-icon></el-button>
          </div>
        </div>
      </div>

      <!-- ====== 网站列表（当前分类下） ====== -->
      <div v-if="currentCat" class="pt-4 border-t border-gray-100 dark:border-[#2d2d2d]">
        <div class="flex items-center justify-between mb-3">
          <span class="text-sm font-semibold text-gray-700 dark:text-gray-300">
            「{{ currentCat.name }}」下的网站
          </span>
          <el-button type="primary" @click="openAddSite">
            <el-icon class="mr-1"><Plus /></el-icon>添加网站
          </el-button>
        </div>

        <div class="space-y-2">
          <div
            v-for="(site, idx) in sites"
            :key="site.id"
            class="flex items-center justify-between p-3 rounded-xl border border-gray-200 dark:border-[#3c3c3c] bg-gray-50 dark:bg-[#252526] hover:border-accent transition-all"
          >
            <div class="flex items-center space-x-3 min-w-0">
              <div class="flex flex-col shrink-0">
                <el-button text size="small" :disabled="idx === 0" @click="onSiteMove(site.id, -1)" class="!h-4 !min-h-0 !p-0.5">
                  <el-icon><ArrowUp /></el-icon>
                </el-button>
                <el-button text size="small" :disabled="idx === sites.length - 1" @click="onSiteMove(site.id, 1)" class="!h-4 !min-h-0 !p-0.5 !ml-0">
                  <el-icon><ArrowDown /></el-icon>
                </el-button>
              </div>
              <div class="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg bg-accent text-white">
                <el-icon class="text-sm"><component :is="site.icon" /></el-icon>
              </div>
              <div class="min-w-0">
                <div class="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{{ site.name }}</div>
                <div class="text-[10px] text-gray-400 font-mono truncate">{{ site.url }}</div>
              </div>
            </div>
            <div class="flex items-center space-x-1 shrink-0">
              <!-- 移动到其他分类 -->
              <el-select
                v-if="moveTargetCats.length > 0"
                placeholder="移动到..."
                size="small"
                style="width: 110px"
                :model-value="''"
                @change="onMoveSite(site, $event)"
              >
                <el-option
                  v-for="c in moveTargetCats"
                  :key="c.id"
                  :label="c.name"
                  :value="c.id"
                />
              </el-select>
              <el-button size="default" text @click="openEditSite(site)"><el-icon><Edit /></el-icon></el-button>
              <el-button size="default" text type="danger" @click="deleteSite(site)"><el-icon><Delete /></el-icon></el-button>
            </div>
          </div>

          <div v-if="sites.length === 0" class="text-center py-8 text-xs text-gray-400">
            暂无网站，点击"添加网站"开始
          </div>
        </div>
      </div>

      <div v-else class="text-center py-8 text-xs text-gray-400 pt-4 border-t border-gray-100 dark:border-[#2d2d2d]">
        请选择一个分类来管理其网站
      </div>
    </div>

    <!-- 分类表单弹窗 -->
    <el-dialog v-model="catDialogVisible" :title="editingCatId ? '编辑分类' : '添加分类'" width="420px" :close-on-click-modal="false">
      <div class="space-y-4 py-2">
        <el-input v-model="catForm.name" placeholder="分类名称" size="default" />
        <div>
          <label class="text-xs text-gray-500 mb-2 block">图标</label>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="icon in iconOptions.slice(0, 12)" :key="icon"
              @click="catForm.icon = icon"
              class="w-9 h-9 flex items-center justify-center rounded-lg border transition-all"
              :class="catForm.icon === icon ? 'border-accent bg-accent-light dark:bg-[#252526] text-accent-text' : 'border-gray-200 dark:border-[#3c3c3c] text-gray-500 hover:border-accent'"
            >
              <el-icon class="text-sm"><component :is="icon" /></el-icon>
            </button>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="catDialogVisible = false" size="default">取消</el-button>
        <el-button type="primary" @click="saveCategory" size="default">保存</el-button>
      </template>
    </el-dialog>

    <!-- 网站表单弹窗 -->
    <el-dialog v-model="siteDialogVisible" :title="editingSiteId ? '编辑网站' : '添加网站'" width="480px" :close-on-click-modal="false">
      <div class="space-y-4 py-2">
        <el-input v-model="siteForm.name" placeholder="网站名称" size="default" />
        <el-input v-model="siteForm.url" placeholder="网址 URL（如 https://example.com）" size="default" />
        <div>
          <label class="text-xs text-gray-500 mb-2 block">图标</label>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="icon in iconOptions" :key="icon"
              @click="siteForm.icon = icon"
              class="w-9 h-9 flex items-center justify-center rounded-lg border transition-all"
              :class="siteForm.icon === icon ? 'border-accent bg-accent-light dark:bg-[#252526] text-accent-text' : 'border-gray-200 dark:border-[#3c3c3c] text-gray-500 hover:border-accent'"
            >
              <el-icon class="text-sm"><component :is="icon" /></el-icon>
            </button>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="siteDialogVisible = false" size="default">取消</el-button>
        <el-button type="primary" @click="saveSite" size="default">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>
