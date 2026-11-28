export interface AppConfig {
  theme: "light" | "dark" | "system";
  layout: "left-right" | "top-bottom";
  fontSize: "small" | "medium" | "large" | "xlarge";
  zoom: number; // 80, 90, 100, 110, 125, 150
  accent: string;      // 皮肤 ID，见 config/skins.ts
  windowWidth: number; // 窗口宽（桌面端记忆）
  windowHeight: number; // 窗口高（桌面端记忆）
}

export interface MenuItem {
  id: string;
  name: string;
  icon: string;
  order: number;
  visible: boolean;
  enabled: boolean;
  url?: string;        // 外部链接 URL
  toolId?: string;      // 直接导航到工具页（无二级菜单时使用）
  children?: MenuItem[];
}

export interface AppInfo {
  name: string;
  appNameEn: string;
  appNameZh: string;
  version: string;
  buildTime: string;
  platform: string;
  tauriVersion: string;
  rustVersion: string;
  vueVersion: string;
  author: string;
  offlineOnly: boolean;
  description: string;
}
