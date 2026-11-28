/**
 * 默认菜单配置
 * - 分组在此定义（DEFAULT_GROUPS），新增分组追加一条即可
 * - 分组下的工具由工具注册表（tools/registry.ts）自动生成，无需在此重复维护
 * - 网站导航为特殊直达型菜单（toolId 指向工具页），其子项为外部链接，保持手工维护
 */
import { MenuItem } from "../types";
import { TOOL_REGISTRY } from "../tools/registry";

// ===== 分组定义（一级菜单） =====
export interface GroupMeta {
  id: string;
  name: string;
  icon: string;
  order: number;
}

export const DEFAULT_GROUPS: GroupMeta[] = [
  { id: "data-tools", name: "数据处理", icon: "Grid", order: 3 },
  { id: "crypto-tools", name: "安全编码", icon: "Key", order: 4 },
  { id: "converter-tools", name: "实用转换", icon: "Clock", order: 5 },
  { id: "productivity-tools", name: "效率工具", icon: "MagicStick", order: 6 },
];

// ===== 网站导航（特殊：一级菜单直达工具页，子项为外部链接） =====
const SITE_NAV_MENU: MenuItem = {
  id: "site-nav",
  name: "网站导航",
  icon: "Connection",
  order: 1,
  visible: true,
  enabled: true,
  toolId: "site-nav",
  children: [
    {
      id: "cat-dev",
      name: "开发类",
      icon: "Cpu",
      order: 1,
      visible: true,
      enabled: true,
      children: [
        { id: "site-github", name: "GitHub", icon: "Platform", order: 1, visible: true, enabled: true, url: "https://github.com" },
        { id: "site-stackoverflow", name: "Stack Overflow", icon: "ChatLineSquare", order: 2, visible: true, enabled: true, url: "https://stackoverflow.com" },
        { id: "site-mdn", name: "MDN Web Docs", icon: "Reading", order: 3, visible: true, enabled: true, url: "https://developer.mozilla.org" },
        { id: "site-crates", name: "crates.io", icon: "Box", order: 4, visible: true, enabled: true, url: "https://crates.io" },
        { id: "site-npm", name: "npm", icon: "Box", order: 5, visible: true, enabled: true, url: "https://www.npmjs.com" },
      ],
    },
    {
      id: "cat-design",
      name: "设计类",
      icon: "Picture",
      order: 2,
      visible: true,
      enabled: true,
      children: [
        { id: "site-figma", name: "Figma", icon: "Brush", order: 1, visible: true, enabled: true, url: "https://www.figma.com" },
        { id: "site-photopea", name: "Photopea", icon: "Picture", order: 2, visible: true, enabled: true, url: "https://www.photopea.com" },
        { id: "site-dribbble", name: "Dribbble", icon: "Picture", order: 3, visible: true, enabled: true, url: "https://dribbble.com" },
      ],
    },
    {
      id: "cat-tools",
      name: "在线工具",
      icon: "SetUp",
      order: 3,
      visible: true,
      enabled: true,
      children: [
        { id: "site-regex101", name: "Regex101", icon: "Search", order: 1, visible: true, enabled: true, url: "https://regex101.com" },
        { id: "site-jsonlint", name: "JSONLint", icon: "Document", order: 2, visible: true, enabled: true, url: "https://jsonlint.com" },
      ],
    },
  ],
};

// ===== 快捷复制（特殊：一级菜单直达工具页，子项为用户自定义目录） =====
// qcdir-all 为内置「全部」视图（order 0 保证始终在最前），记录数据存于 quickcopy.json
const QUICK_COPY_MENU: MenuItem = {
  id: "quick-copy",
  name: "快捷复制",
  icon: "CopyDocument",
  order: 2,
  visible: true,
  enabled: true,
  toolId: "quick-copy",
  children: [
    { id: "qcdir-all", name: "全部", icon: "Files", order: 0, visible: true, enabled: true },
    { id: "qcdir-default", name: "默认目录", icon: "FolderOpened", order: 1, visible: true, enabled: true },
  ],
};

// 由分组定义 + 工具注册表生成默认菜单
export function buildDefaultMenus(): MenuItem[] {
  const groups: MenuItem[] = DEFAULT_GROUPS.map((g) => ({
    id: g.id,
    name: g.name,
    icon: g.icon,
    order: g.order,
    visible: true,
    enabled: true,
    children: TOOL_REGISTRY.filter((t) => t.groupId === g.id).map((t, i) => ({
      id: t.id,
      name: t.name,
      icon: t.icon,
      order: i + 1,
      visible: true,
      enabled: true,
    })),
  }));
  return [SITE_NAV_MENU, QUICK_COPY_MENU, ...groups];
}

export const defaultMenus: MenuItem[] = buildDefaultMenus();
