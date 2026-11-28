import { defineStore } from "pinia";
import { AppConfig, MenuItem, AppInfo } from "../types";
import { defaultMenus, buildDefaultMenus } from "../config/defaultMenu";
import { getTool } from "../tools/registry";
import { applySkinToDocument, DEFAULT_SKIN } from "../config/skins";
import {
  loadConfig,
  saveConfig,
  loadMenus,
  saveMenus,
  openConfigDirectory,
  loadAppInfo as loadAppInfoFromStorage,
  loadDataFile,
  saveDataFile,
} from "../composables/storage";

// 默认系统偏好配置
const DEFAULT_CONFIG: AppConfig = {
  theme: "system",
  layout: "left-right",
  fontSize: "medium",
  zoom: 100,
  accent: DEFAULT_SKIN.id,
  windowWidth: 1280,
  windowHeight: 860,
};

// 深拷贝辅助
function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

function isTauri(): boolean {
  // Tauri v2 默认不注入 __TAURI__，但始终注入 __TAURI_INTERNALS__
  return typeof window !== "undefined" && ("__TAURI_INTERNALS__" in window || "__TAURI__" in window);
}

export const useAppStore = defineStore("app", {
  state: () => ({
    theme: "system" as "light" | "dark" | "system",
    layout: "left-right" as "left-right" | "top-bottom",
    fontSize: "medium" as "small" | "medium" | "large" | "xlarge",
    zoom: 100,
    accent: DEFAULT_SKIN.id as string,
    windowWidth: DEFAULT_CONFIG.windowWidth,
    windowHeight: DEFAULT_CONFIG.windowHeight,
    menus: [] as MenuItem[],
    activeMenuId: "" as string,
    activeSubMenuId: "" as string,
    appInfo: null as AppInfo | null,
    isInitialized: false,
    // 请求打开设置弹窗并定位到指定分类（如 sites 网站管理），由 App.vue 消费
    settingsTarget: null as string | null,
  }),

  getters: {
    // 过滤出启用（enabled）和可见（visible）的一级菜单，并根据 order 排序
    visibleMenus(state): MenuItem[] {
      return state.menus
        .filter((m) => m.enabled && m.visible)
        .map((m) => {
          const children = m.children
            ? m.children
                .filter((c) => c.enabled && c.visible)
                .sort((a, b) => a.order - b.order)
            : [];
          return { ...m, children };
        })
        .sort((a, b) => a.order - b.order);
    },
    // 当前选中一级菜单的所有二级菜单（启用的）
    // 直达型菜单（toolId，如网站导航/快捷复制）的子项为分类/目录，同样展示
    currentSubMenus(): MenuItem[] {
      const activeMenu = this.menus.find((m) => m.id === this.activeMenuId);
      if (!activeMenu || !activeMenu.children) return [];
      return activeMenu.children
        .filter((c) => c.enabled && c.visible)
        .sort((a, b) => a.order - b.order);
    },
    // 可接收工具的目标分组（排除直达型菜单，如网站导航）
    toolGroups(): MenuItem[] {
      return this.menus.filter((m) => !m.toolId).sort((a, b) => a.order - b.order);
    },
  },

  actions: {
    // 初始化应用状态
    async initStore(): Promise<void> {
      try {
        // 1. 加载系统基本配置
        const configStr = await loadConfig();
        if (configStr) {
          const config: Partial<AppConfig> = JSON.parse(configStr);
          this.theme = config.theme || DEFAULT_CONFIG.theme;
          this.layout = config.layout || DEFAULT_CONFIG.layout;
          this.fontSize = config.fontSize || DEFAULT_CONFIG.fontSize;
          this.zoom = config.zoom ?? DEFAULT_CONFIG.zoom;
          this.accent = config.accent || DEFAULT_CONFIG.accent;
          this.windowWidth = config.windowWidth ?? DEFAULT_CONFIG.windowWidth;
          this.windowHeight = config.windowHeight ?? DEFAULT_CONFIG.windowHeight;
        } else {
          Object.assign(this, deepClone(DEFAULT_CONFIG));
          await this.saveConfigToLocal();
        }

        // 2. 加载菜单配置
        const menusStr = await loadMenus();
        if (menusStr) {
          const parsed = JSON.parse(menusStr);
          this.menus = parsed.menus || [];
          // 合并默认菜单中新增的菜单项/工具（已有配置不覆盖）
          this.mergeNewMenus();
          // 清理已从注册表移除的残留工具
          this.pruneRemovedTools();
          await this.saveMenusToLocal();
        } else {
          this.menus = deepClone(defaultMenus);
          await this.saveMenusToLocal();
        }

        // 3. 应用系统效果
        this.applyTheme();
        this.applyFontSize();
        this.applyZoom();
        this.applyAccent();
        await this.applyWindowSize();

        // 4. 初始化默认选中的菜单
        this.initDefaultActiveMenu();

        // 5. 加载关于信息
        this.appInfo = await loadAppInfoFromStorage();

        this.isInitialized = true;
      } catch (e) {
        console.error("初始化应用配置失败，使用默认配置:", e);
        Object.assign(this, deepClone(DEFAULT_CONFIG));
        this.menus = deepClone(defaultMenus);
        this.applyTheme();
        this.applyFontSize();
        this.applyZoom();
        this.applyAccent();
        this.initDefaultActiveMenu();
        this.isInitialized = true;
      }
    },

    // 合并默认配置中新增的菜单。site-nav 做一次性结构迁移：
    // 如果旧数据中 site-nav 的子项是扁平网站（有 url 无 children），替换为分类结构
    mergeNewMenus(): void {
      // quick-copy 结构迁移：旧版本中它是分组下的工具子项，现已升为一级菜单
      for (const m of this.menus) {
        if (!m.children || m.toolId) continue;
        const idx = m.children.findIndex((c) => c.id === "quick-copy");
        if (idx !== -1) {
          m.children.splice(idx, 1);
          m.children.forEach((c, i) => { c.order = i + 1; });
        }
      }
      // 若一级「快捷复制」菜单不存在（老版本升级），为其预留 order 2 的位置，其余菜单顺序后移（保持相对顺序）
      if (!this.menus.some((m) => m.id === "quick-copy")) {
        this.menus.sort((a, b) => a.order - b.order);
        this.menus.forEach((m) => { if (m.order >= 2) m.order += 1; });
      }
      const existingIds = new Set(this.menus.map((m) => m.id));
      for (const def of defaultMenus) {
        if (!existingIds.has(def.id)) {
          this.menus.push(deepClone(def));
          continue;
        }
        // site-nav 结构迁移：旧数据子项是网站（有 url）→ 替换为分类结构
        if (def.id === "site-nav") {
          const existing = this.menus.find((m) => m.id === "site-nav");
          const firstChild = existing?.children?.[0];
          if (firstChild && firstChild.url && !firstChild.children) {
            const idx = this.menus.findIndex((m) => m.id === "site-nav");
            this.menus.splice(idx, 1, deepClone(def));
          }
          continue;
        }
        // 普通分组：合并注册表中新增的工具子项（已有子项保持用户配置）
        const existing = this.menus.find((m) => m.id === def.id);
        if (existing && def.children) {
          if (!existing.children) existing.children = [];
          const childIds = new Set(existing.children.map((c) => c.id));
          for (const child of def.children) {
            if (!childIds.has(child.id)) existing.children.push(deepClone(child));
          }
        }
      }
      this.menus.sort((a, b) => a.order - b.order);
    },

    // 清理已从工具注册表移除的残留工具项（外部链接与直达型菜单不受影响）
    pruneRemovedTools(): void {
      for (const m of this.menus) {
        if (!m.children || m.toolId) continue;
        m.children = m.children.filter((c) => c.url || !!getTool(c.id));
      }
    },

    // 默认激活的菜单
    initDefaultActiveMenu(): void {
      const menus = this.visibleMenus;
      if (menus.length > 0) {
        this.activeMenuId = menus[0].id;
        if (menus[0].children && menus[0].children.length > 0) {
          this.activeSubMenuId = menus[0].children[0].id;
        } else {
          this.activeSubMenuId = "";
        }
      }
    },

    // 选中一级菜单
    selectMenu(menuId: string): void {
      this.activeMenuId = menuId;
      const menu = this.menus.find((m) => m.id === menuId);
      if (menu && menu.children) {
        const visibleSubs = menu.children
          .filter((c) => c.enabled && c.visible)
          .sort((a, b) => a.order - b.order);
        if (visibleSubs.length > 0) {
          this.activeSubMenuId = visibleSubs[0].id;
        } else {
          this.activeSubMenuId = "";
        }
      } else {
        this.activeSubMenuId = "";
      }
    },

    // 选中二级菜单
    selectSubMenu(subId: string): void {
      this.activeSubMenuId = subId;
    },

    // 请求打开设置弹窗并定位到指定分类
    openSettingsAt(category: string): void {
      this.settingsTarget = category;
    },

    // 保存配置
    async saveConfigToLocal(): Promise<void> {
      const config: AppConfig = {
        theme: this.theme,
        layout: this.layout,
        fontSize: this.fontSize,
        zoom: this.zoom,
        accent: this.accent,
        windowWidth: this.windowWidth,
        windowHeight: this.windowHeight,
      };
      await saveConfig(JSON.stringify(config, null, 2));
    },

    // 保存菜单
    async saveMenusToLocal(): Promise<void> {
      const data = { menus: this.menus };
      await saveMenus(JSON.stringify(data, null, 2));
    },

    // ===== 主题 =====
    setTheme(theme: "light" | "dark" | "system"): void {
      this.theme = theme;
      this.applyTheme();
      this.saveConfigToLocal();
    },

    applyTheme(): void {
      const root = document.documentElement;
      let isDark = false;
      if (this.theme === "dark") {
        isDark = true;
      } else if (this.theme === "system") {
        isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      }
      if (isDark) {
        root.classList.add("dark");
      } else {
        root.classList.remove("dark");
      }
    },

    // 监听系统主题变化（系统选项下）
    setupThemeListener(): void {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      mediaQuery.addEventListener("change", () => {
        if (this.theme === "system") {
          this.applyTheme();
        }
      });
    },

    // ===== 皮肤（主题色） =====
    setAccent(accent: string): void {
      this.accent = accent;
      this.applyAccent();
      this.saveConfigToLocal();
    },

    applyAccent(): void {
      applySkinToDocument(this.accent);
    },

    // ===== 布局 =====
    setLayout(layout: "left-right" | "top-bottom"): void {
      this.layout = layout;
      this.saveConfigToLocal();
    },

    // ===== 字体 =====
    setFontSize(fontSize: "small" | "medium" | "large" | "xlarge"): void {
      this.fontSize = fontSize;
      this.applyFontSize();
      this.saveConfigToLocal();
    },

    applyFontSize(): void {
      const body = document.body;
      body.classList.remove(
        "font-size-small",
        "font-size-medium",
        "font-size-large",
        "font-size-xlarge"
      );
      body.classList.add(`font-size-${this.fontSize}`);
    },

    // ===== 缩放 =====
    setZoom(zoom: number): void {
      this.zoom = zoom;
      this.applyZoom();
      this.saveConfigToLocal();
    },

    applyZoom(): void {
      (document.documentElement.style as unknown as Record<string, string>).zoom = `${this.zoom}%`;
    },

    // ===== 窗口大小（桌面端记忆） =====
    // 应用配置中的窗口宽高（仅 Tauri 桌面端生效）
    async applyWindowSize(): Promise<void> {
      if (!isTauri()) return;
      try {
        const { getCurrentWindow } = await import("@tauri-apps/api/window");
        const { LogicalSize } = await import("@tauri-apps/api/dpi");
        await getCurrentWindow().setSize(new LogicalSize(this.windowWidth, this.windowHeight));
      } catch (e) {
        console.warn("应用窗口大小失败:", e);
      }
    },

    // 设置并保存窗口宽高
    async setWindowSize(width: number, height: number): Promise<void> {
      this.windowWidth = width;
      this.windowHeight = height;
      await this.saveConfigToLocal();
      await this.applyWindowSize();
    },

    // 监听手动拖拽窗口边缘调整大小，防抖同步到配置（除以缩放因子保证数值稳定）
    setupWindowSizeListener(): void {
      let timer: ReturnType<typeof setTimeout> | undefined;
      window.addEventListener("resize", () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          const factor = this.zoom / 100;
          const w = Math.round(window.innerWidth / factor);
          const h = Math.round(window.innerHeight / factor);
          if (Math.abs(w - this.windowWidth) > 2 || Math.abs(h - this.windowHeight) > 2) {
            this.windowWidth = w;
            this.windowHeight = h;
            this.saveConfigToLocal();
          }
        }, 600);
      });
    },

    // ===== 分组与工具管理 =====
    // 移动工具到指定分组（立即持久化）
    async moveToolToGroup(toolId: string, targetGroupId: string): Promise<boolean> {
      const target = this.menus.find((m) => m.id === targetGroupId);
      if (!target || target.toolId) return false; // 不能移动到直达型菜单（网站导航）
      let source: MenuItem | undefined;
      let tool: MenuItem | undefined;
      for (const m of this.menus) {
        if (!m.children || m.toolId) continue;
        const found = m.children.find((c) => c.id === toolId && !c.url);
        if (found) {
          source = m;
          tool = found;
          break;
        }
      }
      if (!source || !tool || source.id === target.id) return false;
      source.children = source.children!.filter((c) => c.id !== toolId);
      source.children.forEach((c, i) => { c.order = i + 1; });
      if (!target.children) target.children = [];
      target.children.push({ ...tool, order: target.children.length + 1 });
      await this.saveMenusToLocal();
      return true;
    },

    // 新增自定义分组
    async addGroup(name: string): Promise<boolean> {
      const trimmed = name.trim();
      if (!trimmed) return false;
      const maxOrder = Math.max(0, ...this.menus.map((m) => m.order));
      this.menus.push({
        id: `group-${Date.now()}`,
        name: trimmed,
        icon: "Grid",
        order: maxOrder + 1,
        visible: true,
        enabled: true,
        children: [],
      });
      await this.saveMenusToLocal();
      return true;
    },

    // 删除分组：仅允许删除自定义分组（非内置、非网站导航）且必须为空
    async removeGroup(groupId: string): Promise<boolean> {
      const builtinIds = new Set(buildDefaultMenus().map((m) => m.id));
      const group = this.menus.find((m) => m.id === groupId);
      if (!group || builtinIds.has(groupId)) return false;
      if (group.children && group.children.length > 0) return false;
      this.menus = this.menus.filter((m) => m.id !== groupId);
      if (this.activeMenuId === groupId) this.initDefaultActiveMenu();
      await this.saveMenusToLocal();
      return true;
    },

    // ===== 快捷复制目录管理（二级菜单 = 目录，存于菜单树） =====
    // 获取快捷复制一级菜单（不存在则补建）
    getQuickCopyMenu(): MenuItem {
      let menu = this.menus.find((m) => m.id === "quick-copy");
      if (!menu) {
        menu = {
          id: "quick-copy", name: "快捷复制", icon: "CopyDocument", order: 2,
          visible: true, enabled: true, toolId: "quick-copy",
          children: [{ id: "qcdir-all", name: "全部", icon: "Files", order: 0, visible: true, enabled: true }],
        };
        this.menus.unshift(menu);
      }
      if (!menu.children) menu.children = [];
      // 保证「全部」始终存在且在最前
      if (!menu.children.some((c) => c.id === "qcdir-all")) {
        menu.children.unshift({ id: "qcdir-all", name: "全部", icon: "Files", order: 0, visible: true, enabled: true });
      }
      return menu;
    },

    // 新增目录
    async addQcDir(name: string): Promise<string | null> {
      const trimmed = name.trim();
      if (!trimmed) return null;
      const menu = this.getQuickCopyMenu();
      const maxOrder = menu.children!.reduce((m, c) => Math.max(m, c.order), 0);
      const dir: MenuItem = {
        id: `qcdir-${Date.now()}`, name: trimmed, icon: "FolderOpened",
        order: maxOrder + 1, visible: true, enabled: true,
      };
      menu.children!.push(dir);
      await this.saveMenusToLocal();
      return dir.id;
    },

    // 重命名目录（「全部」不可改）
    async renameQcDir(dirId: string, name: string): Promise<boolean> {
      const trimmed = name.trim();
      if (!trimmed || dirId === "qcdir-all") return false;
      const dir = this.getQuickCopyMenu().children!.find((c) => c.id === dirId);
      if (!dir) return false;
      dir.name = trimmed;
      await this.saveMenusToLocal();
      return true;
    },

    // 删除目录（「全部」不可删；调用方负责处理目录下的记录）
    async removeQcDir(dirId: string): Promise<boolean> {
      if (dirId === "qcdir-all") return false;
      const menu = this.getQuickCopyMenu();
      menu.children = menu.children!.filter((c) => c.id !== dirId);
      menu.children.forEach((c, i) => { c.order = i + 1; });
      if (this.activeSubMenuId === dirId) this.activeSubMenuId = "qcdir-all";
      await this.saveMenusToLocal();
      return true;
    },

    // ===== 重置与数据管理 =====
    // 恢复默认基本配置
    async resetDefaultConfig(): Promise<void> {
      Object.assign(this, deepClone(DEFAULT_CONFIG));
      this.applyTheme();
      this.applyFontSize();
      this.applyZoom();
      this.applyAccent();
      await this.saveConfigToLocal();
    },

    // 恢复默认菜单
    async resetDefaultMenus(): Promise<void> {
      this.menus = deepClone(defaultMenus);
      await this.saveMenusToLocal();
      this.initDefaultActiveMenu();
    },

    // 打开配置所在的物理文件夹
    async openConfigDirectory(): Promise<void> {
      await openConfigDirectory();
    },

    // 导出配置为完整的 JSON 格式（含快捷复制记录、侧栏面板宽度）
    async exportConfigData(): Promise<string> {
      let quickcopy: unknown[] = [];
      try {
        const raw = await loadDataFile("quickcopy");
        if (raw) quickcopy = JSON.parse(raw);
      } catch { /* 数据缺失或损坏时导出空数组 */ }
      // 二级菜单面板宽度（useResizable 存于 localStorage）
      const submenuWidth = parseInt(localStorage.getItem("panel-submenu-width") ?? "", 10) || null;
      const payload = {
        config: {
          theme: this.theme,
          layout: this.layout,
          fontSize: this.fontSize,
          zoom: this.zoom,
          accent: this.accent,
          windowWidth: this.windowWidth,
          windowHeight: this.windowHeight,
        },
        menus: this.menus,
        quickcopy,
        submenuWidth,
      };
      return JSON.stringify(payload, null, 2);
    },

    // 导入配置（含快捷复制记录）
    async importConfigData(jsonStr: string): Promise<boolean> {
      try {
        const data = JSON.parse(jsonStr);
        if (data.config) {
          this.theme = data.config.theme || DEFAULT_CONFIG.theme;
          this.layout = data.config.layout || DEFAULT_CONFIG.layout;
          this.fontSize = data.config.fontSize || DEFAULT_CONFIG.fontSize;
          this.zoom = data.config.zoom ?? DEFAULT_CONFIG.zoom;
          this.accent = data.config.accent || DEFAULT_CONFIG.accent;
          this.windowWidth = data.config.windowWidth ?? DEFAULT_CONFIG.windowWidth;
          this.windowHeight = data.config.windowHeight ?? DEFAULT_CONFIG.windowHeight;
          await this.saveConfigToLocal();
        }
        if (data.menus) {
          this.menus = data.menus;
          await this.saveMenusToLocal();
        }
        if (Array.isArray(data.quickcopy)) {
          await saveDataFile("quickcopy", JSON.stringify(data.quickcopy));
        }
        // 恢复侧栏面板宽度（下次启动生效）
        if (typeof data.submenuWidth === "number" && data.submenuWidth > 0) {
          localStorage.setItem("panel-submenu-width", String(data.submenuWidth));
        }

        this.applyTheme();
        this.applyFontSize();
        this.applyZoom();
        this.applyAccent();
        await this.applyWindowSize();
        this.initDefaultActiveMenu();
        return true;
      } catch (e) {
        console.error("导入配置解析失败:", e);
        return false;
      }
    },
  },
});
