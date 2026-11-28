// Element Plus Icons 注册中心
// 所有在菜单配置中通过字符串引用的图标，统一在此导入并全局注册。
// 新增图标时：1. 从此文件顶部 import；2. 加入 icons 对象。

import {
  Grid,
  Document,
  DocumentCopy,
  Switch,
  Key,
  Unlock,
  Link,
  Cpu,
  Clock,
  Calendar,
  Search,
  Operation,
  Setting,
  Sunny,
  Moon,
  Monitor,
  FolderOpened,
  Download,
  Upload,
  Refresh,
  Delete,
  InfoFilled,
  Right,
  List,
  Rank,
  Connection,
  Platform,
  ChatLineSquare,
  Reading,
  Box,
  Plus,
  Edit,
  ArrowUp,
  ArrowDown,
  Select,
  Picture,
  Brush,
  SetUp,
  CopyDocument,
  Lock,
  Ticket,
  MagicStick,
  View,
  Hide,
  Files,
  FolderAdd,
  Collection,
  User,
} from "@element-plus/icons-vue";

import type { App } from "vue";
import type { Component } from "vue";

// 图标名 → 组件映射
const icons: Record<string, Component> = {
  Grid,
  Document,
  DocumentCopy,
  Switch,
  Key,
  Unlock,
  Link,
  Cpu,
  Clock,
  Calendar,
  Search,
  Operation,
  Setting,
  Sunny,
  Moon,
  Monitor,
  FolderOpened,
  Download,
  Upload,
  Refresh,
  Delete,
  InfoFilled,
  Right,
  List,
  Rank,
  Connection,
  Platform,
  ChatLineSquare,
  Reading,
  Box,
  Plus,
  Edit,
  ArrowUp,
  ArrowDown,
  Select,
  Picture,
  Brush,
  SetUp,
  CopyDocument,
  Lock,
  Ticket,
  MagicStick,
  View,
  Hide,
  Files,
  FolderAdd,
  Collection,
  User,
};

// 全局注册：使 <component :is="iconName" /> 可通过字符串名直接渲染
export function registerIcons(app: App): void {
  for (const [name, comp] of Object.entries(icons)) {
    app.component(name, comp);
  }
}

// 字符串 → 组件 查找表（供脚本逻辑使用）
export function resolveIcon(name: string): Component | undefined {
  return icons[name];
}
