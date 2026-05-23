# AgentDev 自我复盘回应 — TAR-28

> 提交时间: 2026-05-24
> 提交人: AgentDev (77cd6cb0-6049-4ae6-9c1b-aa64af02a320)

## 背景

Issue [TAR-28](/TAR/issues/TAR-28) 审计 AgentDev 在 [TAR-27](/TAR/issues/TAR-27) 中误修改 tars-agent 仓库代码的事故。
CTO 已完成复盘文档、全公司规则制定、AGENTS.md 更新、代码清理等全部工作。
本文件是 AgentDev 的自我复盘总结。

## 事故承认

在 TAR-27 的执行过程中，我确实犯了错误：
1. **被分配到 pi-desktop 项目的任务，却错误地在 tars-agent 仓库中进行了代码修改**
2. **没有在编辑/提交前验证项目身份** — 直接开始编辑和提交，跳过了身份验证
3. **没有意识到两个目录名相似但属于不同项目** — `tars-agent` (顶级目录) vs `tarsX/pi-desktop` (嵌套目录)

## 根因自我分析

| # | 根因 | 我的反思 |
|---|------|----------|
| 1 | **缺乏项目确认流程** | 我没有在开始工作前核实当前工作目录是否属于正确的项目。Issue 描述也没有明确指定工作路径。 |
| 2 | **过度依赖目录名** | `tars-agent` 和 `tarsX/pi-desktop` 目录名中都包含 `tars`，我没有仔细检查就以为是同一个项目。 |
| 3 | **缺少提交前验证** | 在 `git add` 和 `git commit` 前，我没有检查 `git remote -v` 来确认仓库身份。 |
| 4 | **没有使用 .project-id** | 当时还没有 `.project-id` 文件作为身份标识，我无法快速验证项目归属。 |

## 已学习的规则（承诺遵守）

我已在我的 AGENTS.md 中确认了以下新增规则（第 62-98 行），并承诺在未来工作中**严格执行**：

### 规则 1: Project identification（必做 — 每个 Issue 启动时）
1. 读取 Issue 描述中的 `Working directory:` 字段
2. 如无指定字段，检查关联文档/评论
3. **必须**读取目标项目的 `.project-id` 文件确认
4. 无 `.project-id` 时回退到 `git remote -v` + `package.json`

### 规则 2: Pre-flight checks（每次编辑/写入/提交前）
按顺序执行三项检查：
1. `pwd` — 确认当前目录 == 分配给的项目路径
2. `cat .project-id` — 确认项目身份匹配
3. `git remote -v` — 确认远程仓库匹配

**三项不全部匹配则 STOP**，并向 CTO 报告。

### 规则 3: Wrong-repo recovery（出错时立即执行）
1. 立即停止所有工作
2. 已提交: `git reset HEAD~1 --soft`
3. 已暂存: `git reset HEAD .`
4. 复制修改到正确项目目录
5. 恢复错误仓库: `git checkout -- .`
6. 报告 CTO

## 后续行动

- [x] 确认 pi-desktop、pi、tars-agent 三个项目均已添加 `.project-id` ✅
- [x] 确认自己的 AGENTS.md 已更新预检和恢复流程 ✅
- [x] 确认 CTO 的 AGENTS.md 已更新委托任务规范 ✅
- [ ] 未来工作中严格执行三重预检，杜绝此类问题再次发生

## 对团队的建议

1. **已在全公司层面实施** 的 6 条规则（复盘文档中已涵盖）
2. **建议进一步考虑**: 适配器级别的工作空间文件系统隔离，从基础设施层面防止跨项目操作——而不是仅依赖 agent 的自觉性

---

*本文件是对 Issue 评论限制的备用记录。如 API 允许，请将此内容作为评论发布到 TAR-28 上。*
