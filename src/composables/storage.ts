/**
 * 存储适配器：Tauri 文件 I/O → localStorage 降级
 *
 * - Tauri 环境：读写本地 config.json / menu.json 文件
 * - 纯浏览器环境：读写 localStorage，保证 vite dev 也能完整运行
 */
import { invoke } from "@tauri-apps/api/core";
import type { AppInfo } from "../types";

// 运行时检测是否在 Tauri WebView 中
// 注意：Tauri v2 默认不注入 window.__TAURI__（需 withGlobalTauri），
// 但始终注入 __TAURI_INTERNALS__（@tauri-apps/api 依赖它），两者都检测以兼容
function isTauri(): boolean {
  return typeof window !== "undefined" && ("__TAURI_INTERNALS__" in window || "__TAURI__" in window);
}

// ===== 通用 JSON 读写 =====

const STORAGE_PREFIX = "toolbox_";

export async function loadJSON(key: string): Promise<string> {
  if (isTauri()) {
    try {
      return await invoke<string>(`load_${key}`);
    } catch {
      // invoke 失败则回退到 localStorage
    }
  }
  return localStorage.getItem(`${STORAGE_PREFIX}${key}`) ?? "";
}

export async function saveJSON(key: string, content: string): Promise<void> {
  // 始终写 localStorage 作为备份
  localStorage.setItem(`${STORAGE_PREFIX}${key}`, content);

  if (isTauri()) {
    try {
      await invoke(`save_${key}`, { content });
    } catch {
      console.warn(`Tauri save_${key} 失败，已保存到 localStorage`);
    }
  }
}

// ===== 专用快捷方法 =====

export function loadConfig(): Promise<string> {
  return loadJSON("config");
}

export function saveConfig(content: string): Promise<void> {
  return saveJSON("config", content);
}

export function loadMenus(): Promise<string> {
  return loadJSON("menus");
}

export function saveMenus(content: string): Promise<void> {
  return saveJSON("menus", content);
}

// ===== 通用数据文件读写（工具业务数据持久化，如快捷复制记录） =====
// Tauri 环境存 config 目录下 <key>.json；浏览器环境降级 localStorage

export async function loadDataFile(key: string): Promise<string> {
  if (isTauri()) {
    try {
      return await invoke<string>("load_data", { key });
    } catch {
      // invoke 失败则回退到 localStorage
    }
  }
  return localStorage.getItem(`${STORAGE_PREFIX}data_${key}`) ?? "";
}

export async function saveDataFile(key: string, content: string): Promise<void> {
  // 始终写 localStorage 作为备份
  localStorage.setItem(`${STORAGE_PREFIX}data_${key}`, content);

  if (isTauri()) {
    try {
      await invoke("save_data", { key, content });
    } catch {
      console.warn(`Tauri save_data(${key}) 失败，已保存到 localStorage`);
    }
  }
}

// ===== 打开配置目录（仅 Tauri） =====

export async function openConfigDirectory(): Promise<void> {
  if (!isTauri()) {
    console.warn("打开配置目录仅在 Tauri 桌面应用中可用");
    return;
  }
  try {
    await invoke("open_config_dir");
  } catch (e) {
    console.error("无法打开配置目录:", e);
  }
}

// ===== 获取应用信息（仅 Tauri） =====

export async function loadAppInfo(): Promise<AppInfo | null> {
  if (!isTauri()) {
    // 非 Tauri 环境返回静态信息
    return {
      name: "Developer Toolbox",
      appNameEn: "Developer Toolbox",
      appNameZh: "开发者工具箱",
      version: "1.0.0",
      buildTime: "N/A (browser mode)",
      platform: "Browser",
      tauriVersion: "N/A",
      rustVersion: "N/A",
      vueVersion: "3.5.13",
      author: "Rowan",
      offlineOnly: true,
      description: "完全离线的本地开发者实用工具箱，无网络依赖，保护数据安全。",
    };
  }
  try {
    return await invoke<AppInfo>("get_app_info");
  } catch {
    return null;
  }
}
