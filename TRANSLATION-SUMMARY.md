# TAR-56: 所有UI文本替换为中文 — 变更摘要

## 修改范围

共修改 **27 个源文件**，涵盖所有用户可见的UI文本。

### 渲染进程组件（22个文件）

| 文件 | 翻译内容 |
|---|---|
| `Header.tsx` | 侧边栏切换、模型选择、设置按钮的 aria-label/placeholder |
| `Sidebar.tsx` | 会话标题、新建会话按钮 |
| `StatusBar.tsx` | 处理中、会话活跃中、会话计数 |
| `ChatView.tsx` | 欢迎文案、功能标签（读取文件/编辑代码/运行命令/搜索项目） |
| `InputArea.tsx` | 输入框占位符、发送/停止按钮 |
| `MessageBubble.tsx` | 运行状态、思考中提示 |
| `ThinkingBlock.tsx` | 思考标签、字数统计 |
| `ToolCallCard.tsx` | 工具名称（读取/写入/命令/编辑/搜索/查找/列出）、状态摘要 |
| `ToolStrip.tsx` | 状态计数、展开/折叠/筛选按钮 |
| `CodeBlock.tsx` | 代码语言标签、复制按钮 |
| `ChatToolbar.tsx` | aria标签 |
| `SettingsDialog.tsx` | 设置标题、标签页、所有表单标签和选项 |
| `ApiKeys.tsx` | 全部按钮（保存/取消/修改/移除/设置密钥） |
| `ModelConfig.tsx` | 模型选择标签、可用模型信息 |
| `ThemeSelector.tsx` | 主题选项（跟随系统/浅色/深色） |
| `SessionPanel.tsx` | 会话标题、空状态提示 |
| `SessionSelector.tsx` | 搜索、操作菜单（重命名/分支/删除） |
| `SessionDialogs.tsx` | 重命名/删除对话框的全部文案 |
| `SessionTree.tsx` | 空状态、加载失败提示、工具栏（全部展开/折叠） |
| `ToastContainer.tsx` | aria标签 |
| `LoadingSpinner.tsx` | aria标签 |

### 主要进程（5个文件）

| 文件 | 翻译内容 |
|---|---|
| `agent-manager.ts` | 错误消息（"Session not found" → "未找到会话"） |
| `session.ipc.ts` | 会话条目摘要（You→你、Assistant→助手等） |
| `useAgent.ts` | 错误消息（"Failed to create session" → "创建会话失败"） |
| `agent-store.ts` | 错误消息（"An error occurred" → "发生错误"） |

### 未修改的保留英文

- 品牌名称 `pi-desktop`
- 提供商名称（Anthropic、OpenAI、DeepSeek、Google Gemini、xAI Grok）
- 环境变量名称（ANTHROPIC_API_KEY 等）
- 快捷键标签（Ctrl+Shift+N 等）
- 测试文件中的测试内容

## 验证

- TypeScript 类型检查：无新增错误（仅预存的测试文件问题）
- 所有翻译保持合适的长度和语义准确性
