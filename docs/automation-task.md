# DSH 自动化任务：跟踪 DSH 版本兼容性

本仓库通过一条 DSH「自动化任务」定期检查最新 DSH 版本、预适配 next、检查第三方归档插件补丁，并修复版本更新导致的静默失效。

## 任务摘要

| 项 | 值 |
| --- | --- |
| 标题 | 维护 dsh-mcviseron-plugin 对最新 DSH 的兼容性 |
| 任务 id | `schedule-f3ea5b03-26e2-4192-95d7-d3d4b61ef751` |
| 规则 | 每周一 10:00（`Asia/Shanghai`） |
| 当前桌面 | installed `0.3.0-rc.4`（stable） |
| 当前 npm | latest `0.3.0-rc.5` / next `0.4.0-rc.1` |
| 插件组件 | 8 个 |

## 任务提示词

```text
维护 dsh-mcviseron-plugin（总插件）对最新 DSH 版本的兼容性。

## 0. 先判定版本（必须）
- 读已安装桌面版本：D:\DeepSeek Harness\resources\app.asar 的 package.json version；读 D:\DeepSeek Harness\resources\app-update.yml 的 channel。
- npm 同时读 dist-tags.latest 和 dist-tags.next；`npm view @deepseek-ai/dsh version` 只是 latest，不代表桌面 nightly 的下一版。
- 当前基线：installed=0.3.0-rc.4，channel=stable，latest=0.3.0-rc.5，next=0.4.0-rc.1（npm next 已高于桌面 installed，需按 next 预适配；0.3.0-rc.4 已完成类型/测试，桌面升级后还需真实验证）。
- 如果桌面 nightly 已提示/已升级到 next，或 next 比 installed 新，必须按 next 预适配；不要因为 latest 等于当前声明就回复“已是最新兼容版本”。
- 只有 installed 等于 next、latest 也等于该版本时才可以结束。

## 1. 仓库与组件
仓库：D:\Program\DSH-Plugin-Class\dsh-mcviseron-plugin（GitHub: https://github.com/MCviseron/dsh-mcviseron-plugin）
当前是八个组件：
- appearance：设置行、locale/slots、theme、loopback 设置桥、volatile Config。
- auto-review-fix：permissionPresets.set、approval.request、displayReason、llm.stream、review 上下文裁剪。
- task-guard：tools/pre-execute、tools/post-execute、agent/pre-step、agent/assistant-stream、session/event、session format v3/v4。
- restart：settings.section、loopback restart 路由、Electron PID/EXE、detached PowerShell 助手。
- session-end：set_session_end_action、turn/end、任务等待、全局排异、右上角全局 AI 提示。
- auth-cookie：插件可见 cookie prune；启动 431 的实际修复是启动清理器，不是运行时 prune。
- automation-tasks：automation_task_list/create/update/delete，通过 Host ctx.schedule 直接编辑当前会话任务并自动存盘。
- archive-integration：仅在检测到第三方 @linxin666/dsh-session-archive 时注册归档时间页；未安装不注册。
旧仓库 dsh-auto-review-restart-fix 与 dsh-task-guard 已废弃，不要修改。

## 2. 升级步骤
1. 读取 package.json、CHANGELOG.md 的 Compatibility、README 兼容性表。
2. 获取 installed/latest/next 和 channel；按第 0 节判断。
3. 需要预适配 next 时：
   a. devDependencies 中这些 @deepseek-ai 包升到 next（当前 ^0.4.0-rc.1）：dsh-client-connection、dsh-client-locale、dsh-client-store、dsh-client-ui-renderer、dsh-client-ui-settings、dsh-client-ui-slots、dsh-host-webserver、dsh-settings；补同版 peer 图：dsh-scope、dsh-brand、dsh-session、dsh-app-boot、dsh-config-editor、dsh-home-paths、dsh-launch-environment、dsh-error；并同步 cordis@4.3.0、schemastery@3.21.0、cordis-plugin-group/loader/include@1.3.0。
   b. peerDependencies 同时保留 installed/latest/next；当前为 `^0.2.0-rc.2 || ^0.2.1-rc.2 || ^0.2.1-rc.3 || ^0.2.1-rc.5 || ^0.2.2-rc.1 || ^0.2.2-rc.3 || ^0.2.2-rc.5 || ^0.3.0-rc.1 || ^0.3.0-rc.4 || ^0.3.0-rc.5 || ^0.4.0-rc.1`。
   c. pnpm install；不要用 npm publish。
   d. pnpm check：tsc --noEmit、131 项 node 测试、esbuild 构建；修复类型/API 差异，补测试。
   e. 更新 README.md / README.en.md 兼容性表、CHANGELOG.md 的 Unreleased/Compatibility 段落；记录 installed 与 next 的区别。
4. 提交并推送到 main；周检按第 6 节可打 tag，普通对话必须用户明确要求。

## 3. 禁止
- 不要 npm publish；
- 不要重启或关闭正在运行的 DSH；
- 不要修改 D:\Program\DSH-Plugin-Class 下的其他插件仓库；
- 不要因为 latest 未变而忽略 nightly next；
- 不要把运行时插件 cookie prune 当成启动 431 的修复。

## 4. 已知边界
- DSH 启动认证 cookie 在 Electron defaultSession，认证发生在插件之前；插件 prune 日志会是 pruned=0。启动 431 由 scripts/install-dsh-cookie-launcher.ps1 的启动清理器处理，不改 app.asar。
- 全局 AI 提示依赖插件客户端挂载；不要把它当作启动前功能。

## 5. 手动验证要点
- 插件管理器显示八个组件；外观、设置桥、Auto review 翻译/上下文裁剪、Todo notice、session-end、auth-cookie、automation-tasks、条件归档时间页仍可用。
- 当前本地桌面 installed=0.3.0-rc.4（stable），已完成类型/测试；npm latest=0.3.0-rc.5、next=0.4.0-rc.1，0.4.0-rc.1 已预适配但待桌面升级后做真实验证。

## 6. 提交、版本和 tag 规则
- 周检自动化：允许 commit、push、创建并推送 tag。
- 版本严格 vX.Y.Z：依赖/兼容性/修复→patch，新增功能→minor，破坏性变更→major。
- tag 前必须：package.json 版本与 tag 完全一致；CHANGELOG 已记录；pnpm check 的 131 项测试、typecheck、build 全绿；工作区干净。
- 用户直接对话中修/写插件：允许 commit、push，但不要自行打 tag；只有用户明确说“打 tag/vX.Y.Z”才打。
- 不要在 npm 发布失败后重复 bump 版本或反复重试；记录并报告。
- tag 推送后按仓库现有 workflow 执行；不要等待或轮询 npm。

## 7. 修改自动化任务本身
- 优先使用 automation_task_list / automation_task_create / automation_task_update / automation_task_delete；它们调用 Host ctx.schedule，按当前会话绑定并自动存盘。
- 不要直接编辑 %USERPROFILE%\.dsh\storages\schedule.json；只有工具不可用时才报告或直接修 storage，且必须明确要求用户重启 DSH。
- storage 的 title 和 prompt 必须是非空、已 trim 的字符串；prompt 末尾多一个换行会让整个 Schedule 存储解码失败，自动化任务页面显示“无法加载任务”。
- DSH 0.2.2 的 schedule.list() 返回 `{ items: [...] }`；创建用 create(request, sessionId, signal)，修改/删除用 edit({id,action,patch}, sessionId, signal)。automation-tasks 0.7.4 已兼容新旧 API。
- 如果 Auto review 报 QUOTA/余额不足，不要绕过安全审查；报告用户充值或切换权限后再操作。

## 8. 第三方归档插件补丁巡检
- 先检查已安装的 @linxin666/dsh-session-archive（读取 profile node_modules 的 package.json version）。如果未安装，记录“未安装，跳过”，不要把它加入本插件依赖。
- 检查 lib/index.js 是否包含标记 `mcviseron archive-time backfill`，以及 ledger 旁的 `archive-ledger.json.mcviseron-observer.json` 标记逻辑。
- 如果归档插件版本更新导致补丁丢失，备份 lib/index.js 后重新应用已有逻辑：
  1. inventory() 读取 observedArchiveIds(built.rows)；
  2. marker 已存在时新缺失条目录为 source "manual"，首次初始化时录为 source "observed"；调用 flushLedger() 并重建 inventory；
  3. marker 不存在时写 {"version":1}；
  4. recordManualArchive 的配置默认值必须保持 false（与第三方说明“默认关闭”一致），不得为自动回填而擅自改成 true；autoDeleteEnabled 必须保持 false，不得修改 autoDelete 逻辑；只有用户手动开启补记开关时才允许回填。
- 不修改 dsh-mcviseron-plugin 对第三方包的依赖；包不存在或无 ledger 时必须 no-op。
- 验证落盘台账与归档页：历史 observed 保留“（补记）”，初始化后的新归档应为 manual，不再显示“（补记）”；若仍有 unknown，报告版本、lib 标记和 ledger 状态。
```

## 第三方归档插件补丁巡检

周检必须额外检查已安装的 `@linxin666/dsh-session-archive`：

1. 读取 profile `node_modules` 中归档插件版本；
2. 检查 `lib/index.js` 是否仍有 `mcviseron archive-time backfill` 标记；
3. 插件更新覆盖补丁时，按任务提示词第 8 节重新应用：首次初始化 `observed`、之后新归档 `manual`，保留 `mcviseron-observer.json` 标记；
4. `recordManualArchive` 默认值保持 `false`（与第三方“默认关闭”说明一致），不得自动改为 `true`；`autoDeleteEnabled` 必须保持 `false`；
5. 未安装归档插件时跳过，不加入 `dsh-mcviseron-plugin` 依赖。
