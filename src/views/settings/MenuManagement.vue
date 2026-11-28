<script setup lang="ts">
import { ref, computed } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { useAppStore } from "../../stores/appStore";
import { buildDefaultMenus } from "../../config/defaultMenu";
import { getTool } from "../../tools/registry";
import type { MenuItem } from "../../types";

const appStore = useAppStore();

const activeTab = ref<"level1" | "level2">("level1");
const selectedParentId = ref<string>("");

// 内置分组 ID（不允许删除）
const builtinIds = new Set(buildDefaultMenus().map((m) => m.id));

// 当前选择的父菜单下的二级菜单
const selectedParentMenu = computed<MenuItem | undefined>(() => {
  return appStore.menus.find((m) => m.id === selectedParentId.value);
});

// 可接收工具的目标分组（排除当前分组与直达型菜单）
const moveTargets = computed<MenuItem[]>(() => {
  return appStore.toolGroups.filter((g) => g.id !== selectedParentId.value);
});

// 初始化选中第一个父菜单
if (appStore.menus.length > 0) {
  selectedParentId.value = appStore.menus[0].id;
}

// 设置启用/禁用
function setEnabled(menu: MenuItem, value: boolean): void {
  menu.enabled = value;
  appStore.saveMenusToLocal();
}

// 设置显示/隐藏
function setVisible(menu: MenuItem, value: boolean): void {
  menu.visible = value;
  appStore.saveMenusToLocal();
}

// 模板事件处理器（避免 template 中的隐式 any）
function onVisibleChange(menu: MenuItem, val: unknown): void {
  setVisible(menu, !!val);
}
function onEnabledChange(menu: MenuItem, val: unknown): void {
  setEnabled(menu, !!val);
}

// 是否为可移动的工具项（在注册表中存在且非外部链接）
function isMovableTool(item: MenuItem): boolean {
  return !item.url && !!getTool(item.id) && item.id !== "site-nav";
}

// 移动工具到目标分组
async function onMoveTool(toolId: string, val: unknown): Promise<void> {
  const targetGroupId = String(val || "");
  if (!targetGroupId) return;
  const ok = await appStore.moveToolToGroup(toolId, targetGroupId);
  if (ok) {
    const target = appStore.menus.find((m) => m.id === targetGroupId);
    ElMessage.success(`已移动到「${target?.name ?? targetGroupId}」`);
  } else {
    ElMessage.warning("移动失败：目标分组不可用");
  }
}

// ===== 分组管理 =====
// 新增自定义分组
async function onAddGroup(): Promise<void> {
  try {
    const { value } = await ElMessageBox.prompt("请输入新分组名称", "新增分组", {
      confirmButtonText: "创建",
      cancelButtonText: "取消",
      inputPlaceholder: "例如：我的常用",
      inputValidator: (v: string) => (v && v.trim() ? true : "名称不能为空"),
    });
    const ok = await appStore.addGroup(value);
    if (ok) ElMessage.success("分组已创建，可将工具移动进该分组");
  } catch { /* 用户取消 */ }
}

// 删除自定义分组（仅空分组可删）
async function onRemoveGroup(menu: MenuItem): Promise<void> {
  if (menu.children && menu.children.length > 0) {
    ElMessage.warning("该分组下还有工具，请先将工具移动到其他分组");
    return;
  }
  try {
    await ElMessageBox.confirm(`确定删除分组「${menu.name}」？此操作不可撤销。`, "删除分组", { type: "warning" });
  } catch { return; }
  const ok = await appStore.removeGroup(menu.id);
  if (ok) {
    ElMessage.success("分组已删除");
    if (selectedParentId.value === menu.id) {
      selectedParentId.value = appStore.menus[0]?.id || "";
    }
  } else {
    ElMessage.warning("内置分组不可删除");
  }
}

// ===== 上下移动排序（替代拖拽，稳定可靠） =====
// 一级菜单排序
const sortedMenus = computed<MenuItem[]>(() => {
  return [...appStore.menus].sort((a, b) => a.order - b.order);
});

function moveLevel1(menuId: string, dir: -1 | 1): void {
  const list = sortedMenus.value;
  const idx = list.findIndex((m) => m.id === menuId);
  const swapIdx = idx + dir;
  if (idx === -1 || swapIdx < 0 || swapIdx >= list.length) return;
  [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
  list.forEach((m, i) => { m.order = i + 1; });
  appStore.saveMenusToLocal();
}

// 二级菜单排序（当前所选父菜单内）
const sortedChildren = computed<MenuItem[]>(() => {
  const parent = selectedParentMenu.value;
  if (!parent?.children) return [];
  return [...parent.children].sort((a, b) => a.order - b.order);
});

function moveLevel2(childId: string, dir: -1 | 1): void {
  const parent = selectedParentMenu.value;
  if (!parent?.children) return;
  const list = sortedChildren.value;
  const idx = list.findIndex((c) => c.id === childId);
  const swapIdx = idx + dir;
  if (idx === -1 || swapIdx < 0 || swapIdx >= list.length) return;
  [list[idx], list[swapIdx]] = [list[swapIdx], list[idx]];
  list.forEach((c, i) => { c.order = i + 1; });
  parent.children = list;
  appStore.saveMenusToLocal();
}

// 重置一级菜单
async function resetLevel1(): Promise<void> {
  try {
    await ElMessageBox.confirm("将恢复一级菜单排序及显隐状态为默认值，是否继续？", "确认", { type: "warning" });
  } catch { return; }
  await appStore.resetDefaultMenus();
  selectedParentId.value = appStore.menus[0]?.id || "";
  ElMessage.success("一级菜单已恢复默认");
}

// 重置二级菜单：仅恢复当前所选父菜单的子项为默认值（不影响其他菜单）
// 注意：网站导航会重置为默认分类与网站；快捷复制会移除自定义目录（记录保留在「全部」）
async function resetLevel2(): Promise<void> {
  const parent = selectedParentMenu.value;
  if (!parent) return;
  const def = buildDefaultMenus().find((m) => m.id === parent.id);
  if (!def) {
    ElMessage.warning("自定义分组没有默认值可恢复");
    return;
  }
  try {
    await ElMessageBox.confirm(
      `将恢复「${parent.name}」下的二级菜单为默认值，其中的自定义内容会被移除，是否继续？`,
      "确认",
      { type: "warning" }
    );
  } catch { return; }
  parent.children = JSON.parse(JSON.stringify(def.children ?? []));
  await appStore.saveMenusToLocal();
  ElMessage.success("二级菜单已恢复默认");
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h3 class="text-base font-semibold leading-6 text-gray-900 dark:text-white">菜单管理</h3>
      <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">管理分组的启用状态、可见性和排列顺序；可将工具自由移动到任意分组，改动自动保存。</p>
    </div>

    <div class="pt-2 border-t border-gray-100 dark:border-[#2d2d2d]">
      <el-tabs v-model="activeTab">
        <!-- ============== 分组管理（一级菜单） ============== -->
        <el-tab-pane label="分组管理" name="level1">
          <div class="space-y-3 pt-2">
            <div class="flex items-center justify-between mb-3">
              <span class="text-xs text-gray-500">共 {{ appStore.menus.length }} 个分组，点击右侧箭头调整顺序</span>
              <div class="flex items-center space-x-2">
                <el-button text type="primary" @click="onAddGroup">
                  <el-icon class="mr-1"><Plus /></el-icon>
                  新增分组
                </el-button>
                <el-button text @click="resetLevel1">
                  <el-icon class="mr-1"><Refresh /></el-icon>
                  恢复默认
                </el-button>
              </div>
            </div>

            <div
              v-for="(menu, idx) in sortedMenus"
              :key="menu.id"
              class="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-[#252526] border border-gray-200 dark:border-[#3c3c3c] transition-all duration-150 hover:border-accent"
            >
              <div class="flex items-center space-x-3">
                <!-- 上下排序按钮 -->
                <div class="flex flex-col">
                  <el-button text size="small" :disabled="idx === 0" @click="moveLevel1(menu.id, -1)" class="!h-4 !min-h-0 !p-0.5">
                    <el-icon><ArrowUp /></el-icon>
                  </el-button>
                  <el-button text size="small" :disabled="idx === sortedMenus.length - 1" @click="moveLevel1(menu.id, 1)" class="!h-4 !min-h-0 !p-0.5 !ml-0">
                    <el-icon><ArrowDown /></el-icon>
                  </el-button>
                </div>
                <!-- 图标 + 名称 -->
                <div class="flex items-center space-x-2">
                  <el-icon class="text-base text-gray-500"><component :is="menu.icon" /></el-icon>
                  <span class="text-sm font-medium text-gray-800 dark:text-gray-200">{{ menu.name }}</span>
                  <span class="text-[10px] text-gray-400 font-mono">{{ menu.id }}</span>
                  <span v-if="!builtinIds.has(menu.id)" class="text-[10px] text-accent-text font-mono">自定义</span>
                </div>
              </div>

              <div class="flex items-center space-x-4">
                <el-tooltip v-if="!builtinIds.has(menu.id)" content="删除该空分组" placement="top">
                  <el-button text type="danger" size="small" @click.stop="onRemoveGroup(menu)">
                    <el-icon><Delete /></el-icon>
                  </el-button>
                </el-tooltip>
                <el-tooltip content="在侧栏显示或隐藏" placement="top">
                  <el-switch
                    :model-value="menu.visible"
                    @change="onVisibleChange(menu, $event)"
                    size="small"
                    active-text="可见"
                    inactive-text="隐藏"
                  />
                </el-tooltip>
                <el-tooltip content="启用以正常使用该分组" placement="top">
                  <el-switch
                    :model-value="menu.enabled"
                    @change="onEnabledChange(menu, $event)"
                    size="small"
                    active-text="启用"
                    inactive-text="禁用"
                  />
                </el-tooltip>
              </div>
            </div>
          </div>
        </el-tab-pane>

        <!-- ============== 工具管理（二级菜单） ============== -->
        <el-tab-pane label="工具管理" name="level2">
          <div class="space-y-4 pt-2">
            <!-- 选择分组 -->
            <div class="flex items-center space-x-3">
              <span class="text-xs text-gray-500 shrink-0">选择分组：</span>
              <el-select v-model="selectedParentId" style="width: 240px" size="small">
                <el-option
                  v-for="m in appStore.menus"
                  :key="m.id"
                  :label="m.name"
                  :value="m.id"
                />
              </el-select>
            </div>

            <div v-if="selectedParentMenu && selectedParentMenu.children && selectedParentMenu.children.length > 0">
              <div class="flex items-center justify-between mb-3">
                <span class="text-xs text-gray-500">
                  共 {{ selectedParentMenu.children.length }} 项，点击右侧箭头调整顺序
                </span>
                <el-button text @click="resetLevel2">
                  <el-icon class="mr-1"><Refresh /></el-icon>
                  恢复默认
                </el-button>
              </div>

              <div
                v-for="(child, idx) in sortedChildren"
                :key="child.id"
                class="flex items-center justify-between p-3 mb-2 rounded-lg bg-gray-50 dark:bg-[#252526] border border-gray-200 dark:border-[#3c3c3c] transition-all duration-150 hover:border-accent"
              >
                <div class="flex items-center space-x-3">
                  <div class="flex flex-col">
                    <el-button text size="small" :disabled="idx === 0" @click="moveLevel2(child.id, -1)" class="!h-4 !min-h-0 !p-0.5">
                      <el-icon><ArrowUp /></el-icon>
                    </el-button>
                    <el-button text size="small" :disabled="idx === sortedChildren.length - 1" @click="moveLevel2(child.id, 1)" class="!h-4 !min-h-0 !p-0.5 !ml-0">
                      <el-icon><ArrowDown /></el-icon>
                    </el-button>
                  </div>
                  <div class="flex items-center space-x-2">
                    <el-icon class="text-base text-gray-500"><component :is="child.icon" /></el-icon>
                    <span class="text-sm font-medium text-gray-800 dark:text-gray-200">{{ child.name }}</span>
                    <span class="text-[10px] text-gray-400 font-mono">{{ child.id }}</span>
                  </div>
                </div>

                <div class="flex items-center space-x-4">
                  <!-- 移动到其他分组（仅工具项） -->
                  <el-select
                    v-if="isMovableTool(child) && moveTargets.length > 0"
                    placeholder="移动到..."
                    size="small"
                    style="width: 130px"
                    :model-value="''"
                    @change="onMoveTool(child.id, $event)"
                  >
                    <el-option
                      v-for="g in moveTargets"
                      :key="g.id"
                      :label="g.name"
                      :value="g.id"
                    />
                  </el-select>
                  <el-switch
                    :model-value="child.visible"
                    @change="onVisibleChange(child, $event)"
                    size="small"
                    active-text="可见"
                    inactive-text="隐藏"
                  />
                  <el-switch
                    :model-value="child.enabled"
                    @change="onEnabledChange(child, $event)"
                    size="small"
                    active-text="启用"
                    inactive-text="禁用"
                  />
                </div>
              </div>
            </div>

            <div v-else class="text-center py-10 text-xs text-gray-400">
              该分组下暂无内容，可在其他分组中将工具移动过来
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>
