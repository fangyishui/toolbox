# Developer Toolbox · 开发者工具箱

> 完全离线的本地开发者实用工具箱。基于 Tauri 2 + Vue 3 + Rust 构建，无网络依赖、数据不出本机，保护隐私与安全。
> A fully offline local developer toolbox. Built with Tauri 2 + Vue 3 + Rust, no network dependency, all data stays on your machine for privacy and safety.

[English](#english) · [中文](#中文)

---

<a name="english"></a>

## ✨ Features

### Built-in Tools

| Group | Tools |
| --- | --- |
| Website Navigation | Card-based site launcher, custom categories, one-click open, move cards across categories |
| Quick Copy | Login credentials (multiple account/password pairs per site) / Token / text snippets, custom directories, click-to-copy rows, password masking and detail dialog |
| Data Processing | JSON formatter, XML formatter, YAML / JSON converter |
| Security Encoding | Base64 codec, URL codec, Hash generator (MD5 / SHA family) |
| Utility Conversion | Timestamp converter, regex tester, Cron expression generator |
| Productivity | UUID batch generator, strong password generator |

### UI & Personalization

- **7 skins**: default blue / indigo / cyan / emerald / orange / rose / violet, applied site-wide with one click
- **Light / dark / system** theme
- **Two layouts**: left-right (VSCode style) / top-bottom
- **Window memory**: window size, panel width, font size, zoom are restored on next launch
- **Free grouping**: move tools between groups with arrow buttons, in-group sorting, custom groups

### Data Management

- **Export / Import**: full state (appearance + menus + sites + quick-copy records) as JSON, restore anytime
- **Config Profiles**: multiple full-state snapshots (Profile 1 / Profile 2 …), switch with one click
- **Local storage**: all data lives in local JSON files, viewable in one click

> ⚠️ The exported JSON may contain plaintext accounts, passwords, tokens and other sensitive data. Keep it in a trusted place and **never** upload it to public repositories or share it with others.

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- Rust toolchain (desktop only): [rustup](https://rustup.rs/)

### Install & Run

```bash
npm install

# Browser preview (fast, no Rust required)
npm run dev
# open http://localhost:1420

# Desktop dev mode (full features: window memory / config file I/O)
npm run tauri dev

# Build desktop installers
npm run tauri build
```

> The first `npm run tauri dev` compiles Rust dependencies (about 2–5 minutes). The window appears after compilation; subsequent builds are incremental and fast.

## 🗂 Project Structure

```
├── src/                        # Frontend (Vue 3 + TypeScript)
│   ├── tools/registry.ts       # Tool registry: single entry for adding tools
│   ├── config/
│   │   ├── defaultMenu.ts      # Menu group definitions
│   │   └── skins.ts            # Skin presets
│   ├── stores/appStore.ts      # Global state (theme/menu/window/directory)
│   ├── composables/storage.ts  # Storage adapter (Tauri file ↔ localStorage fallback)
│   ├── layouts/                # Left-right / top-bottom layouts
│   └── views/
│       ├── tools/              # Tool pages
│       └── settings/           # Settings pages (appearance/layout/sites/menu/data)
└── src-tauri/                  # Desktop backend (Rust)
    └── src/lib.rs              # Config & data file read/write commands
```

## 🔧 Adding a Tool

Two steps only, no menu config changes needed:

1. Create a component under `src/views/tools/`, e.g. `MyTool.vue`
2. Append one entry to `TOOL_REGISTRY` in `src/tools/registry.ts`:

```ts
tool({ id: "my-tool", name: "My Tool", icon: "SetUp", description: "What it does", groupId: "data-tools" },
  () => import("../views/tools/MyTool.vue")),
```

It appears in the group on next launch. Removing the entry removes the tool (stale menu leftovers are auto-cleaned).

## 💾 Data Location

- Desktop: `%APPDATA%/com.rowan.tauri-app/` (open directly via Settings → Data Management → Open Config Directory)
  - `config.json` preferences / `menu.json` menus & sites / `quickcopy.json` quick-copy records / `profiles.json` config profiles
- Browser mode: localStorage

The current version persists data as **independent JSON files**, not SQLite — you can inspect them with any text editor. To migrate to SQLite later, only the `src/composables/storage.ts` adapter and the Rust read/write commands need to change; tool pages stay untouched.

## 📦 Tech Stack

Vue 3 · TypeScript · Vite · Pinia · Element Plus · Tailwind CSS · Tauri 2 · Rust

## 📄 License

Licensed under the **Apache License 2.0**. You may use it freely, including for commercial purposes, provided you retain the copyright notice, license and NOTICE. See [LICENSE](./LICENSE) for the full text.

---

<a name="中文"></a>

## ✨ 功能特性

### 内置工具

| 分组 | 工具 |
| --- | --- |
| 网站导航 | 常用网站卡片式导航，自定义分类、一键打开、跨分类移动 |
| 快捷复制 | 登录信息（一个网站可存多组账号密码）/ Token / 文本片段，自定义目录，整行点击复制，密码掩码与详情弹窗 |
| 数据处理 | JSON 格式化、XML 格式化、YAML / JSON 互转 |
| 安全编码 | Base64 编解码、URL 编解码、Hash 计算器（MD5 / SHA 系列） |
| 实用转换 | 时间戳转换、正则表达式测试、Cron 表达式生成 |
| 效率工具 | UUID 批量生成器、高强度密码生成器 |

### 界面与个性化

- **7 套皮肤**：默认蓝 / 靛青 / 青绿 / 翠绿 / 活力橙 / 玫红 / 紫罗兰，一键切换全站生效
- **明暗主题**：浅色 / 深色 / 跟随系统
- **双布局**：左右布局（VSCode 风格）/ 上下布局自由切换
- **窗口记忆**：窗口宽高、面板宽度、字体大小、界面缩放，下次启动自动恢复
- **自由分组**：工具可用箭头在分组间移动、组内排序，支持新建自定义分组

### 数据管理

- **配置导出 / 导入**：完整状态（外观 + 菜单 + 网站导航 + 快捷复制记录）导出为 JSON，随时恢复
- **配置方案**：多份完整状态快照（方案 1 / 方案 2…），一键切换
- **本地存储**：所有数据保存在本机配置目录的 JSON 文件中，可一键打开查看

> ⚠️ 导出的配置 JSON 可能包含账号、密码、Token 等明文敏感信息。请仅保存在可信位置，**不要上传到公开仓库或发送给他人**。

## 🚀 快速开始

### 环境要求

- Node.js 18+
- Rust 工具链（桌面端需要）：[rustup](https://rustup.rs/)

### 安装与运行

```bash
npm install

# 浏览器预览模式（快速体验，无需 Rust）
npm run dev
# 打开 http://localhost:1420

# 桌面端开发模式（完整功能：窗口记忆 / 配置文件读写）
npm run tauri dev

# 打包桌面安装包
npm run tauri build
```

> 首次运行 `npm run tauri dev` 需要编译 Rust 依赖（约 2–5 分钟），窗口会在编译完成后弹出，之后增量编译很快。

## 🗂 项目结构

```
├── src/                        # 前端（Vue 3 + TypeScript）
│   ├── tools/registry.ts       # 工具注册表：新增工具的唯一入口
│   ├── config/
│   │   ├── defaultMenu.ts      # 菜单分组定义
│   │   └── skins.ts            # 皮肤预设
│   ├── stores/appStore.ts      # 全局状态（主题/菜单/窗口/目录管理）
│   ├── composables/storage.ts  # 存储适配层（Tauri 文件 ↔ localStorage 降级）
│   ├── layouts/                # 左右 / 上下两种布局
│   └── views/
│       ├── tools/              # 各工具页面
│       └── settings/           # 设置页（外观/布局/网站/菜单/数据）
└── src-tauri/                  # 桌面端（Rust）
    └── src/lib.rs              # 配置与数据文件的读写命令
```

## 🔧 如何新增一个工具

只需两步，无需改动菜单配置：

1. 在 `src/views/tools/` 下新建组件，如 `MyTool.vue`
2. 在 `src/tools/registry.ts` 的 `TOOL_REGISTRY` 追加一条：

```ts
tool({ id: "my-tool", name: "我的工具", icon: "SetUp", description: "功能简述", groupId: "data-tools" },
  () => import("../views/tools/MyTool.vue")),
```

启动后自动出现在对应分组；删除注册项即移除工具（历史菜单残留会自动清理）。

## 💾 数据存储位置

- 桌面端：`%APPDATA%/com.rowan.tauri-app/`（可在 设置 → 数据管理 → 打开配置目录 直达）
  - `config.json` 系统偏好 / `menu.json` 菜单与网站 / `quickcopy.json` 快捷复制记录 / `profiles.json` 配置方案
- 浏览器模式：存于 localStorage

当前版本使用**独立 JSON 文件**持久化，不是 SQLite，可直接用文本编辑器查看。后续如需迁移到 SQLite，只需调整 `src/composables/storage.ts` 适配层和 Rust 数据读写命令，工具页面无需整体重写。

## 📦 技术栈

Vue 3 · TypeScript · Vite · Pinia · Element Plus · Tailwind CSS · Tauri 2 · Rust

## 📄 开源协议

采用 **Apache License 2.0**。允许免费使用、修改和商用，但需保留版权声明、许可证和 NOTICE。完整文本见 [LICENSE](./LICENSE)。
