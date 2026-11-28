/**
 * 工具注册表：功能模块化的唯一入口
 *
 * 新增工具只需两步：
 *   1. 在 src/views/tools/ 下新建组件文件
 *   2. 在下方 TOOL_REGISTRY 追加一条注册项（指定默认分组 groupId）
 * 删除工具：移除注册项即可，历史 menu.json 中的残留会在启动时自动清理。
 */
import { defineAsyncComponent } from "vue";
import type { Component } from "vue";

export interface ToolMeta {
  id: string;           // 工具唯一 ID（与路由 /tool/:toolId 对应）
  name: string;         // 显示名称
  icon: string;         // Element Plus 图标名（需在 icons.ts 注册）
  description: string;  // 功能简述
  groupId: string;      // 默认所属分组 ID（见 config/defaultMenu.ts 的分组定义）
  component: Component; // 懒加载组件
}

// 注册辅助：自动包装为异步组件
function tool(meta: Omit<ToolMeta, "component">, loader: () => Promise<unknown>): ToolMeta {
  return { ...meta, component: defineAsyncComponent(loader as () => Promise<{ default: Component }>) };
}

export const TOOL_REGISTRY: ToolMeta[] = [
  // ===== 网站导航（直达型工具，分组即自身） =====
  tool({ id: "site-nav", name: "网站导航", icon: "Connection", description: "常用技术网站快速导航", groupId: "site-nav" },
    () => import("../views/tools/SiteLauncher.vue")),

  // ===== 数据处理 =====
  tool({ id: "json-format", name: "JSON 格式化", icon: "Document", description: "JSON 美化、压缩与校验", groupId: "data-tools" },
    () => import("../views/tools/JsonFormatter.vue")),
  tool({ id: "xml-format", name: "XML 格式化", icon: "DocumentCopy", description: "XML 美化与压缩", groupId: "data-tools" },
    () => import("../views/tools/XmlFormatter.vue")),
  tool({ id: "yaml-json", name: "YAML / JSON 转换", icon: "Switch", description: "YAML 与 JSON 互转", groupId: "data-tools" },
    () => import("../views/tools/YamlJsonConverter.vue")),

  // ===== 安全编码 =====
  tool({ id: "base64-codec", name: "Base64 编解码", icon: "Unlock", description: "Base64 编码与解码", groupId: "crypto-tools" },
    () => import("../views/tools/Base64Codec.vue")),
  tool({ id: "url-codec", name: "URL 编解码", icon: "Link", description: "URL 编码与解码", groupId: "crypto-tools" },
    () => import("../views/tools/UrlCodec.vue")),
  tool({ id: "hash-generator", name: "Hash 计算器", icon: "Cpu", description: "MD5 / SHA 系列哈希计算", groupId: "crypto-tools" },
    () => import("../views/tools/HashGenerator.vue")),

  // ===== 实用转换 =====
  tool({ id: "timestamp-conv", name: "时间戳转换", icon: "Calendar", description: "时间戳与日期互转", groupId: "converter-tools" },
    () => import("../views/tools/TimestampConverter.vue")),
  tool({ id: "regex-tester", name: "正则测试", icon: "Search", description: "正则表达式在线测试", groupId: "converter-tools" },
    () => import("../views/tools/RegexTester.vue")),
  tool({ id: "cron-generator", name: "Cron 表达式生成", icon: "Operation", description: "可视化生成 Cron 表达式", groupId: "converter-tools" },
    () => import("../views/tools/CronGenerator.vue")),

  // ===== 快捷复制（直达型一级菜单，二级菜单为用户自定义目录） =====
  tool({ id: "quick-copy", name: "快捷复制", icon: "CopyDocument", description: "账号密码等信息管理与一键复制", groupId: "quick-copy" },
    () => import("../views/tools/QuickCopy.vue")),

  // ===== 效率工具 =====
  tool({ id: "uuid-gen", name: "UUID 生成器", icon: "Ticket", description: "批量生成 UUID", groupId: "productivity-tools" },
    () => import("../views/tools/UuidGenerator.vue")),
  tool({ id: "password-gen", name: "密码生成器", icon: "Lock", description: "生成高强度随机密码", groupId: "productivity-tools" },
    () => import("../views/tools/PasswordGenerator.vue")),
];

// 工具 ID → 元数据 查找表
export const toolMap: Record<string, ToolMeta> = Object.fromEntries(TOOL_REGISTRY.map((t) => [t.id, t]));

export function getTool(id: string): ToolMeta | undefined {
  return toolMap[id];
}
