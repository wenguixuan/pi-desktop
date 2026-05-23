# pi-desktop 架构方案

## 1. 概述

pi-desktop 是一个桌面 GUI 应用程序，封装了 [pi coding agent](https://github.com/badlogic/pi-mono) SDK（`@mariozechner/pi-coding-agent`）。它在保留 pi 全部功能（扩展、技能、主题、会话、多模型支持）的基础上，提供原生的桌面交互体验。

## 2. 开发原则

以下原则是开发过程中必须遵守的铁律，任何实现决策都必须以此为准绳：

### 2.1 设计模式优先

- **必须使用良好的设计模式** — 任何功能实现前，先确定适用的设计模式（如观察者模式用于事件流、工厂模式用于创建 SDK 会话、策略模式用于多模型切换、适配器模式用于 IPC 桥接）
- **禁止反模式** — 避免单例滥用、上帝对象、循环依赖、面条式代码
- **代码评审中必须论证设计模式的合理性**

### 2.2 追求最优解

- **不满足于「能跑就行」** — 每次 PR 都应该是对当前问题的最优解，而非权宜之计
- **性能与可维护性并重** — 在合理的时间复杂度内优先保证代码可读性和可测试性
- **新技术评估** — 引入新依赖或框架前，至少评估 3 个候选方案，记录选型理由

### 2.3 零技术债

- **零容忍** — 不允许 TODO/FIXME/HACK 遗留到下一阶段。任何技术债必须先记录到债项跟踪器，获得 CTO 批准后才能暂时搁置
- **即用即清** — 每个 PR 在合并前必须清理自己引入的所有 lint 警告、类型错误、冗余代码
- **重构作为工作的一部分** — 碰到的旧代码问题，顺手修掉，不要留到「专门的重构 PR」

### 2.4 自动化验证

- **测试先行** — 核心模块（AgentManager、IPC 层、状态管理）必须有单元测试覆盖
- **类型安全** — 禁止 `any` 类型滥用，严格模式 TypeScript
- **CI 门禁** — 所有 PR 必须通过 lint、类型检查、单元测试后才能合并

## 3. 技术选型

| 层级 | 技术 | 理由 |
|------|------|------|
| **桌面壳** | Electron 33+ | 直接集成 Node.js 进程，pi SDK 无需 sidecar |
| **前端** | React 18 + TypeScript | 丰富的组件生态，开发效率高 |
| **构建工具** | Vite 6 | 快速 HMR，构建优化好 |
| **IPC 通信** | Electron contextBridge + ipcRenderer/ipcMain | 安全的类型化通道通信 |
| **UI 框架** | Tailwind CSS + Radix UI | 快速开发，可访问组件 |
| **状态管理** | Zustand | 轻量级，TypeScript 友好，无模板代码 |
| **终端模拟** | xterm.js + node-pty | 桌面内嵌交互式终端 |
| **Markdown 渲染** | react-markdown + rehype | 渲染 agent 响应文本 |

### 为什么选 Electron 而不是 Tauri

- **pi SDK 是 Node.js 原生** — Electron 的主进程直接运行 Node.js。Tauri 需要一个 Node.js sidecar 进程通过 RPC 通信，增加复杂性和延迟。
- **丰富的文件系统访问** — pi 工具（read、write、bash、edit）需要完整的文件系统和进程访问权限，Electron 原生支持。
- **成熟的生态系统** — Electron 的调试、打包（electron-builder）、自动更新工具都经过了充分验证。
- **pi SDK 的 TUI 包**（`InteractiveMode`）可以在内嵌终端视图中复用。

## 3. 系统架构

```
┌──────────────────────────────────────────────────────────────────┐
│                    pi-desktop 应用程序                            │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │             渲染进程 (React)                              │    │
│  │                                                          │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────┐ │    │
│  │  │ 聊天视图  │  │ 会话管理  │  │ 设置面板  │  │ 终端视图 │ │    │
│  │  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬────┘ │    │
│  │       │              │             │              │       │    │
│  │  ┌────▼──────────────▼─────────────▼──────────────▼────┐ │    │
│  │  │              IPC 客户端层 (preload.ts)                │ │    │
│  │  │   - 通过 contextBridge 的类型化通道                   │ │    │
│  │  │   - 流式事件订阅                                      │ │    │
│  │  └───────────────────────┬─────────────────────────────┘ │    │
│  └──────────────────────────┼───────────────────────────────┘    │
│                             │ IPC                                │
│  ┌──────────────────────────▼─────────────────────────────────┐  │
│  │                主进程 (Electron + Node.js)                   │  │
│  │                                                             │  │
│  │  ┌──────────────────┐  ┌──────────────────┐                │  │
│  │  │ Agent 管理器      │  │ 会话管理器        │                │  │
│  │  │ - pi SDK 会话    │  │ - 会话 CRUD      │                │  │
│  │  │ - 模型注册表     │  │ - 树形导航        │                │  │
│  │  │ - 工具配置       │  │ - Fork/克隆      │                │  │
│  │  └────────┬─────────┘  └────────┬─────────┘                │  │
│  │           │                      │                          │  │
│  │  ┌────────▼──────────────────────▼──────────────────────┐  │  │
│  │  │                  pi SDK 核心                          │  │  │
│  │  │  @mariozechner/pi-coding-agent                       │  │  │
│  │  │  - createAgentSession / createAgentSessionRuntime    │  │  │
│  │  │  - AuthStorage, ModelRegistry, SessionManager        │  │  │
│  │  │  - 扩展加载, 技能解析                                │  │  │
│  │  │  - 事件流 (message_update, tool_execution)           │  │  │
│  │  └───────────────────────────────────────────────────────┘  │  │
│  │                                                             │  │
│  │  ┌──────────────────────────────────────────────────────┐  │  │
│  │  │              原生服务                                  │  │  │
│  │  │  - 文件系统访问                                        │  │  │
│  │  │  - Shell 执行 (child_process)                          │  │  │
│  │  │  - 原生对话框 (文件选择器, 模型配置)                   │  │  │
│  │  │  - 窗口管理                                            │  │  │
│  │  │  - 自动更新                                            │  │  │
│  │  └──────────────────────────────────────────────────────┘  │  │
│  └─────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

## 4. 核心功能

### MVP（第一阶段）

| 功能 | 说明 |
|------|------|
| **聊天界面** | 基于消息的 pi agent 交互，流式响应，代码高亮 |
| **会话管理** | 创建、恢复、Fork、浏览会话，树形导航 |
| **模型选择** | 从已配置的模型中选择（Anthropic、OpenAI、DeepSeek 等）|
| **设置配置** | API 密钥、思考级别、主题选择 |
| **文件附件** | 拖拽或粘贴图片到聊天中 |
| **工具执行展示** | 工具调用（read、write、bash、edit、grep、find、ls）的可视化反馈 |
| **暗色/亮色主题** | 跟随系统主题，允许手动切换 |
| **扩展加载** | 从 `~/.pi/agent/extensions/` 和 `.pi/extensions/` 加载 pi 扩展 |

### 第二阶段

| 功能 | 说明 |
|------|------|
| **内嵌终端** | xterm.js + node-pty，桌面内可直接使用终端 |
| **文件浏览器** | 侧边栏可视化文件树，支持快速操作 |
| **差异视图** | edit/write 工具操作的直观差异对比 |
| **会话历史浏览器** | 可搜索的历史会话，支持预览 |
| **多窗口支持** | 不同窗口中运行多个 agent 会话 |
| **工作区管理** | 多个项目工作区，每项目独立设置 |

### 第三阶段

| 功能 | 说明 |
|------|------|
| **自动更新** | 通过 electron-updater 后台静默更新 |
| **自定义主题构建器** | 可视化创建和预览 pi 主题 |
| **扩展管理器** | 从 UI 浏览、安装和管理扩展 |
| **Pi 包支持** | 安装和管理 pi 包（npm/git 源）|
| **Agent 技能库** | 浏览和启停已安装的技能 |

## 5. 项目结构

```
pi-desktop/
├── package.json
├── tsconfig.json
├── vite.config.ts                  # 渲染进程 Vite 配置
├── electron-builder.yml            # 打包配置
│
├── src/
│   ├── main/                       # Electron 主进程
│   │   ├── index.ts                # 应用入口，窗口创建
│   │   ├── ipc/                    # IPC 处理器
│   │   │   ├── agent.ipc.ts        # Agent 相关 IPC
│   │   │   ├── session.ipc.ts      # 会话管理 IPC
│   │   │   ├── settings.ipc.ts     # 设置 IPC
│   │   │   └── file.ipc.ts         # 文件系统 IPC
│   │   ├── agent/                  # pi SDK 集成
│   │   │   ├── agent-manager.ts    # 管理 pi SDK agent 会话
│   │   │   ├── session-bridge.ts   # 桥接 pi 会话事件到 IPC
│   │   │   └── model-provider.ts   # 模型配置
│   │   └── services/               # 原生服务
│   │       ├── settings.ts         # 设置管理
│   │       └── updater.ts          # 自动更新服务
│   │
│   ├── preload/
│   │   └── index.ts                # contextBridge API 定义
│   │
│   └── renderer/                   # React 前端
│       ├── index.html
│       ├── main.tsx                # React 入口
│       ├── App.tsx                 # 根组件，含路由
│       ├── components/
│       │   ├── Chat/               # 聊天界面组件
│       │   │   ├── ChatView.tsx
│       │   │   ├── MessageList.tsx
│       │   │   ├── MessageBubble.tsx
│       │   │   ├── CodeBlock.tsx
│       │   │   ├── ToolCallCard.tsx
│       │   │   └── InputArea.tsx
│       │   ├── Session/            # 会话管理
│       │   │   ├── SessionPanel.tsx
│       │   │   ├── SessionTree.tsx
│       │   │   └── SessionSelector.tsx
│       │   ├── Settings/           # 设置面板
│       │   │   ├── SettingsDialog.tsx
│       │   │   ├── ModelConfig.tsx
│       │   │   ├── ApiKeys.tsx
│       │   │   └── ThemeSelector.tsx
│       │   ├── Layout/             # 布局组件
│       │   │   ├── Sidebar.tsx
│       │   │   ├── Header.tsx
│       │   │   └── StatusBar.tsx
│       │   └── Common/             # 共享 UI 组件
│       │       ├── MarkdownRenderer.tsx
│       │       ├── LoadingSpinner.tsx
│       │       └── IconButton.tsx
│       ├── hooks/
│       │   ├── useAgent.ts         # Agent 交互 React Hook
│       │   ├── useSessions.ts      # 会话管理 React Hook
│       │   ├── useSettings.ts      # 设置 React Hook
│       │   └── useTheme.ts         # 主题 React Hook
│       ├── stores/
│       │   ├── agent-store.ts      # Zustand agent 状态
│       │   ├── session-store.ts    # Zustand 会话状态
│       │   ├── settings-store.ts   # Zustand 设置状态
│       │   └── ui-store.ts         # Zustand UI 状态
│       ├── types/
│       │   └── ipc.d.ts            # IPC 通道 TypeScript 类型
│       └── styles/
│           └── globals.css         # 全局样式 + Tailwind
│
├── resources/                      # 应用资源（图标等）
└── scripts/
    └── dev.mjs                     # 开发脚本
```

## 6. IPC API 设计

渲染进程和主进程之间通过 `preload/index.ts` 中定义的类型化 IPC 通道通信，通过 `window.electronAPI` 暴露。

### Agent 通道

```typescript
interface AgentAPI {
  createSession(options: { cwd: string; model?: string }): Promise<string>;  // 返回 sessionId
  prompt(sessionId: string, text: string, options?: { images?: string[] }): Promise<void>;
  steer(sessionId: string, text: string): Promise<void>;    // 流式中的转向消息
  followUp(sessionId: string, text: string): Promise<void>;  // 流式后的跟进消息
  abort(sessionId: string): Promise<void>;                   // 中止当前操作
  onAgentEvent(callback: (event: AgentEvent) => void): () => void;  // 订阅 agent 事件
  getModels(): Promise<ModelInfo[]>;
  setModel(sessionId: string, modelId: string): Promise<void>;
  setThinkingLevel(sessionId: string, level: ThinkingLevel): Promise<void>;
}
```

### 会话通道

```typescript
interface SessionAPI {
  listSessions(): Promise<SessionInfo[]>;
  openSession(path: string): Promise<string>;  // 返回 sessionId
  forkSession(entryId: string): Promise<string>;  // 返回 sessionId
  deleteSession(path: string): Promise<void>;
  getSessionTree(sessionId: string): Promise<SessionTreeNode>;
}
```

### 设置通道

```typescript
interface SettingsAPI {
  getSettings(): Promise<Settings>;
  updateSetting(key: string, value: unknown): Promise<void>;
  getApiKeys(): Promise<Record<string, string>>;
  setApiKey(provider: string, key: string): Promise<void>;
  selectDirectory(): Promise<string | null>;  // 原生对话框
}
```

## 7. 数据流

### 用户发送消息

```
用户输入消息 → React InputArea
  → IPC: agent.prompt(sessionId, text)
    → 主进程: AgentManager.prompt(sessionId, text)
      → pi SDK: session.prompt(text)
        → Agent 处理（LLM 调用、工具执行）
        → 发出事件: message_update, tool_execution_start/end
      → 主进程: AgentManager 通过 IPC 转发事件
    → IPC: onAgentEvent({ type: 'message_update', ... })
  → React: Zustand 状态更新 → UI 重新渲染
```

### 工具执行流程

```
Agent 决定使用工具
  → pi SDK 发出 tool_execution_start
    → 主进程 → IPC → 渲染进程显示 "运行中: bash ls -la"
  → pi SDK 执行工具（如 bash）
    → pi SDK 发出 tool_execution_update（流式输出）
    → 主进程 → IPC → 渲染进程实时更新工具输出
  → pi SDK 发出 tool_execution_end
    → 主进程 → IPC → 渲染进程标记工具执行完毕
  → Agent 继续处理，工具结果已加入上下文
```

## 8. 安全考虑

- **启用上下文隔离** — 渲染进程不能直接访问 Node.js/Electron API
- **IPC 白名单** — 只有特定通道通过 preload 暴露
- **文件系统范围限制** — pi 工具在工作目录范围内操作，需用户确认
- **API 密钥存储** 在 `~/.pi/agent/auth.json`（与 pi CLI 一致），不在应用内部存储
- **渲染进程不能直接执行 Shell** — 所有 Shell 命令都通过 pi SDK 的 bash 工具执行
- **扩展隔离** — 扩展在主进程中运行，权限与 pi CLI 相同

## 9. 开发阶段

### 第零阶段：项目脚手架（预计 1-2 天）
- [ ] 初始化项目（package.json、TypeScript、Vite、Electron）
- [ ] 配置 electron-builder 打包
- [ ] 搭建开发工作流（Vite 开发服务器 + Electron 热重载）
- [ ] 创建基础窗口 + React 渲染进程
- [ ] 接入 preload 脚本和 contextBridge

### 第一阶段：核心 Agent 集成（预计 3-5 天）
- [ ] 使用 pi SDK 实现 AgentManager
- [ ] 构建 Agent 通信 IPC 层
- [ ] 创建聊天 UI（消息列表、输入区、流式渲染）
- [ ] 实现会话创建/恢复
- [ ] 模型选择 UI
- [ ] 基本设置（API 密钥、主题）

### 第二阶段：会话管理（预计 2-3 天）
- [ ] 侧边栏会话树形可视化
- [ ] 会话列表 + 搜索
- [ ] Fork/克隆功能
- [ ] 会话自动保存和恢复

### 第三阶段：打磨与高级功能（预计 3-5 天）
- [ ] 代码高亮 + 主题匹配
- [ ] 工具调用可视化卡片
- [ ] 文件附件（拖拽、粘贴）
- [ ] 扩展加载和显示
- [ ] 打包和自动更新
- [ ] 性能优化

## 10. 风险与应对

| 风险 | 应对措施 |
|------|----------|
| pi SDK 持续开发中，API 可能变化 | 锁定版本，使用文档化的公开 API，编写集成测试 |
| Electron 内存占用大 | 使用 V8 快照，懒加载屏幕，分析内存使用 |
| Windows 上 bash 工具需要 pty | 使用 node-pty，fallback 到 cross-spawn |
| 扩展兼容性 | 扩展在主进程运行 — 与 pi CLI 环境一致 |
| 会话文件格式变化 | 使用 pi SDK 的 SessionManager，已处理版本兼容 |

## 11. 测试策略

- **单元测试**: Vitest 测试 stores、IPC 处理器和工具函数
- **集成测试**: 使用模拟模型测试 agent 创建和 prompt 流程
- **E2E 测试**: Playwright + electron 进行完整 UI 测试
- **手动测试**: macOS（主平台）冒烟测试，Windows/Linux（次要）

## 12. 构建与分发

- **Electron Builder** 打包（dmg、exe、AppImage/deb）
- **自动更新** 通过 electron-updater，使用 GitHub Releases 或 S3
- **代码签名** macOS 和 Windows
- **最小化打包** — 不包含 pi CLI 二进制，只内嵌 SDK 代码
