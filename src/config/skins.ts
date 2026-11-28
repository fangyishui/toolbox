/**
 * 皮肤预设：自定义主题色
 * 新增皮肤只需在 SKINS 中追加一条记录（提供主色即可，浅色衍生色自动计算）
 */

export interface SkinMeta {
  id: string;      // 皮肤唯一 ID
  name: string;    // 显示名称
  primary: string; // 主色（按钮、选中态）
}

export const SKINS: SkinMeta[] = [
  { id: "blue", name: "默认蓝", primary: "#2563eb" },
  { id: "indigo", name: "靛青", primary: "#4f46e5" },
  { id: "teal", name: "青绿", primary: "#0d9488" },
  { id: "green", name: "翠绿", primary: "#16a34a" },
  { id: "orange", name: "活力橙", primary: "#ea580c" },
  { id: "rose", name: "玫红", primary: "#e11d48" },
  { id: "violet", name: "紫罗兰", primary: "#7c3aed" },
];

export const DEFAULT_SKIN = SKINS[0];

export function getSkin(id: string): SkinMeta {
  return SKINS.find((s) => s.id === id) ?? DEFAULT_SKIN;
}

// 两个 hex 颜色按比例混合（weight 为 color2 占比），用于生成 Element Plus 的浅/深衍生色
function mixHex(hex1: string, hex2: string, weight: number): string {
  const parse = (h: string): [number, number, number] => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
  const [r1, g1, b1] = parse(hex1);
  const [r2, g2, b2] = parse(hex2);
  const r = Math.round(r1 * (1 - weight) + r2 * weight);
  const g = Math.round(g1 * (1 - weight) + g2 * weight);
  const b = Math.round(b1 * (1 - weight) + b2 * weight);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/**
 * 把皮肤应用到文档根节点的 CSS 变量
 * - --accent-* 供 Tailwind accent 调色板与自定义样式使用
 * - --el-color-primary* 覆盖 Element Plus 主色系
 */
export function applySkinToDocument(id: string): void {
  const skin = getSkin(id);
  const root = document.documentElement;
  root.style.setProperty("--accent-primary", skin.primary);
  root.style.setProperty("--accent-hover", mixHex(skin.primary, "#000000", 0.15));
  root.style.setProperty("--accent-light", mixHex(skin.primary, "#ffffff", 0.92));
  root.style.setProperty("--accent-text", skin.primary);

  root.style.setProperty("--el-color-primary", skin.primary);
  root.style.setProperty("--el-color-primary-dark-2", mixHex(skin.primary, "#000000", 0.2));
  root.style.setProperty("--el-color-primary-light-3", mixHex(skin.primary, "#ffffff", 0.3));
  root.style.setProperty("--el-color-primary-light-5", mixHex(skin.primary, "#ffffff", 0.5));
  root.style.setProperty("--el-color-primary-light-7", mixHex(skin.primary, "#ffffff", 0.7));
  root.style.setProperty("--el-color-primary-light-8", mixHex(skin.primary, "#ffffff", 0.8));
  root.style.setProperty("--el-color-primary-light-9", mixHex(skin.primary, "#ffffff", 0.9));
}
