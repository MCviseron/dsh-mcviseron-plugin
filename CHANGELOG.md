## [0.8.10] - 2026-12-27

### Compatibility

- **预适配 DSH `0.4.0-rc.1`（next）**：devDependencies 升级到 0.4.0-rc.1，同步 `cordis@4.3.0`、`schemastery@3.21.0`、`cordis-plugin-group/include/loader@1.3.0`；peerDependencies 追加 `^0.3.0-rc.5`、`^0.4.0-rc.1`。
- 当前桌面 installed 为 `0.3.0-rc.4`（stable）；latest 为 `0.3.0-rc.5`，next 为 `0.4.0-rc.1`。

### Tests

- 合计 **131 项测试**；typecheck、build 全绿。

## [0.8.9] - 2026-12-20

### Compatibility

- **预适配 DSH `0.3.0-rc.4`（nightly next）**：开发依赖升级到 0.3.0-rc.4，同步 `cordis@4.2.1`、`schemastery@3.20.1`、`cordis-plugin-group/include/loader@1.2.1`；peerDependencies 追加 `^0.3.0-rc.4`。当前桌面安装仍为 `0.3.0-rc.1`。

### Tests

- 合计 **131 项测试**；typecheck、build 全绿。

## [0.8.8] - 2026-12-14

### Fixed

- **Cordis 4.2 服务访问**：`appearance` 诊断与 `archive-integration` 不再用 `ctx.loader` 直接属性访问（4.2 会因缺少 inject 抛错），改为优先 `ctx.get('loader')` 并保留旧式 fallback；否则归档时间页会静默不注册。
- **审批翻译诊断**：审批包装器安装日志改为检查 traceable 服务的原始 target，避免把 Cordis 代理身份比较误报成失败；翻译跳过/失败原因写入同一日志，便于确认 DSH 0.3 的 approval/llm 路由。

### Tests

- 合计 **131 项测试**；typecheck、build 全绿。

## [0.8.7] - 2026-12-14

### Fixed

- **审批理由不翻译（DSH 0.3）**：0.3 的账户路由 provider 需要请求携带 owning sessionId；审批翻译的 llm.stream 补上 sessionId，否则翻译请求失败后静默回退英文。
- 审批包装器安装结果写入 %TEMP%\\dsh-mcviseron-auto-review.log（installed / assignment-did-not-stick / failed），便于确认 DSH 0.3 的 approval 服务是否可包装。

### Tests

- 合计 **130 项测试**；typecheck、build 全绿。

## [Unreleased]

### Compatibility

- **DSH `0.3.0-rc.1` 真实运行时验证**：桌面已升级到 0.3.0-rc.1（stable channel）；插件条目 active，automation_task_list 与 set_session_end_action 正常，130 项测试全绿。0.3 的全局 Web 认证会让未带浏览器 cookie 的直接 HTTP 请求返回 401，这是 DSH 新行为，不是插件路由故障。

## [0.8.6] - 2026-12-13

### Compatibility

- **预适配 DSH `0.3.0-rc.1`（nightly next）**：开发依赖升级到 0.3.0-rc.1，并同步 `cordis@4.2.0`、`schemastery@3.20.0`、`cordis-plugin-group/include/loader@1.2.0`；补齐 `dsh-llm` 0.3.0-rc.1 以满足 `dsh-session` 的 peer 图。peerDependencies 追加 `^0.3.0-rc.1`。
- **Cordis 4.2 移除 `ctx.root`**：`session-end` 的 `session/event` 监听、`auth-cookie` 的 `webserver/index-inject`、`auto-review-fix` 的关机预设守卫不再依赖 `ctx.root`；改为在当前 context 上监听事件，并用 fiber 链上溯根 fiber 判断宿主是否仍在运行，同时保留旧版 `root` 兼容分支。
- 复核 0.3.0-rc.1 的 Auto review 请求仍为 `purpose: 'auto-review'` + `ENVIRONMENT` 首条消息 + 每条历史一个 JSON，0.7.6 的上下文裁剪继续兼容；Schedule 的 `list({}) -> { items }` / `create(request, sessionId, signal)` / `edit({ id, action, patch }, sessionId, signal)` 签名不变。

### Tests

- 合计 **130 项测试**；typecheck、build 全绿。

## [0.8.5] - 2026-12-06

### Reverted

- **回退 0.8.4 的 Windows 重启 helper**：恢复原来的 Task Scheduler 直接启动应用逻辑；移除等待旧 main/host PID 的 PowerShell helper。设置页和侧边栏仍共用原重启路由。

### Tests

- 合计 **130 项测试**；typecheck、build 全绿。

## [0.8.4] - 2026-12-06

### Fixed

- **Windows 重启偶发只关闭不拉起**：Task Scheduler 在旧 Electron/Host 尚未完全退出时就启动新实例，单实例锁会让新进程直接退出。现在任务 action 改为隐藏的 PowerShell helper，先等待旧 main/host PID 消失（最多 30 秒），再启动应用；设置页和侧边栏共用同一路由，二者都修复。

### Tests

- 合计 **131 项测试**；typecheck、build 全绿。

## [0.8.3] - 2026-11-22

### Added

- **侧边栏底部重启快捷入口**：注册 `sidebar.footer.action`，在设置菜单上方增加「重启 DSH」按钮；宽栏显示图标+文字，窄栏只显示图标。点击复用现有重启路由，设置页的重启/关闭按钮保持不变。路由不可用时按钮自动隐藏。

### Fixed

- **任务列表 todo 不翻译**：`translateTodoContent` 之前只构造 notice，官方任务面板仍显示英文。现在通过 `session.append('todo/write', { todos })` 写入「中文（English）」的新快照；未来 `todo_write` 在 `todo/write` 事件后迁移，已有列表在下一次 `agent/pre-step` / turn 边界迁移，状态不变。
- 注意：DSH 在 `tools/pre-execute` 前会 deepFreeze 工具参数，不能直接改写 `todo_write` arguments；因此采用 session 快照迁移，而不是修改执行参数。

### Docs

- README / SECURITY / 设置项文案说明：`translateTodoContent` 会写入并显示中文标题，已有列表下次 turn 迁移。

### Tests

- 合计 **130 项测试**；typecheck、build 全绿。

## [0.8.2] - 2026-11-22（未发布，由 0.8.3 取代）

### Fixed

- **自动化任务 API 的组件内文本**：Settings → MCviseron 插件 → 组件新增「自动化任务 API」行；automation-tasks 的 system prompt 补入 DSH 0.2.2 的 `schedule.list/create/edit` 签名及旧版兼容说明，避免组件只暴露工具名而没有管理 API 文本。

### Tests

- 129 项测试；typecheck、build 全绿。

## [0.8.1] - 2026-11-22

### Fixed

- **Linux CI 测试环境差异**：`resolveRestartTarget` 的 Linux 目标单测不再假定必然是 reexec；CI  runner 若带 systemd 环境变量时允许 supervisor-exit，具体模式由 `resolveProcessRestartTarget` 的独立测试覆盖。

### Tests

- 129 项测试；typecheck、build 全绿。

## [0.8.0] - 2026-11-22（未发布，由 0.8.1 取代）

### Added

- **Linux / Web / 云服务器重启与关闭**：重启目标从 Windows 桌面扩展到非 Windows Host 进程。systemd / Docker / Kubernetes / PID 1 使用 supervisor-exit（退出码 75）；普通 `dsh web` 使用 detached reexec helper，等待旧 PID 退出后再启动同一 argv/cwd。可用 `DSH_MCVISERON_RESTART_MODE=reexec|supervisor-exit` 覆盖。
- **设置页「重启 / 关闭」**：状态显示 desktop / reexec / supervisor-exit；新增关闭 DSH 按钮；Linux/Web 下 `set_session_end_action` 的 restart/close 可用，OS 关机仍为 Windows-only。
- **文档**：新增 [docs/linux-restart.md](docs/linux-restart.md)，包含 systemd、Docker、Kubernetes 和普通 CLI 的部署/停止策略。

### Tests

- 合计 **129 项测试**；typecheck、build 全绿。

## [0.7.8] - 2026-11-22

### Fixed

- **GitHub Actions Linux 测试失败**：`test/archive-integration.test.ts` 固定使用 Windows 临时目录，Linux runner 上 `mkdtemp` 失败。改为按 `TEMP` / `TMPDIR` / 平台默认目录选择，Windows 与 Linux 均可运行。

### Tests

- 合计 **126 项测试**；`pnpm install --frozen-lockfile`、typecheck、build 全绿。

## [0.7.7] - 2026-11-15

### Compatibility

- **预适配 DSH `0.2.2-rc.5`（nightly next）**：开发依赖升级到 0.2.2-rc.5，peer 范围加入 `^0.2.2-rc.5`，补齐 `dsh-error` rc.5 peer 图；当前桌面安装仍为 `0.2.2-rc.3`，真实运行时验证待桌面升级后补做。
- 复核 rc.5 的 Auto review 请求仍为 `purpose: auto-review` + 每条历史 JSON，0.7.6 的上下文裁剪逻辑兼容该格式。

### Tests

- 合计 **126 项测试**；typecheck、build 全绿。

## [0.7.6] - 2026-11-15

### Fixed

- **DSH 0.2.2 Auto review 请求未被裁剪**：0.2.2 把 reviewer 历史改成 `purpose: auto-review` + 每条消息一个 JSON 条目，旧版 `FILTERED_HISTORY` 检测永远不命中，长会话仍会 `CONTEXT_WINDOW_EXCEEDED`。现在按 `purpose` 识别新格式，保留 ENVIRONMENT、pending action、全部用户/父级指令、每种工具最新 schema 和最近 32 条；旧格式继续兼容。
- **上下文预算**：默认历史预算从 120k 提升到 200k 字符，旧工具参数/图片/超长 schema 继续压缩，减少长会话下 reviewer 丢失上下文。

### Tests

- 合计 **126 项测试**；typecheck、build 全绿。

## [0.7.5] - 2026-11-15

### Added

- **可选归档时间集成**：新增 Host 状态接口与「归档时间」设置子页；仅当 Loader 中存在已启用的第三方 `@linxin666/dsh-session-archive` 时注册/显示，未安装或禁用时不显示、不加载。页面显示归档台账统计（历史补记 / 正常记录 / 未知）并提供刷新。
- **不依赖第三方插件**：本插件不 import 归档插件；只通过 Loader 名称探测和台账文件读取提供可选状态。缺失时路由仍返回 `available:false`，客户端不注册标签页和组件行。

### Tests

- 合计 **124 项测试**；typecheck、build 全绿。

## [0.7.4] - 2026-11-15

### Compatibility

- **适配 DSH 0.2.2-rc.3 的 Schedule 管理 API**：list 返回分页 { items }；create(request, sessionId, signal)、edit({ id, action, patch }, sessionId, signal) 取代旧的 create(sessionId, args) / update / delete。automation-tasks 同时兼容旧 API 与新 API，并保留旧工具参数到新 timing 的映射。

### Fixed

- **自动化任务列表/创建/修改/删除**：修复 0.2.2-rc.3 下 schedule.update is not a function、{ items } 分页形状和 schedule.edit 调用；新增现代 API 回归测试。

### Tests

- 合计 **122 项测试**；typecheck、build 全绿。

## [0.7.3] - 2026-11-15

### Compatibility

- **预适配 DSH `0.2.2-rc.3`（nightly next）**：开发依赖升级到 0.2.2-rc.3；peer 范围加入 `^0.2.2-rc.3`。当前桌面仍为 `0.2.2-rc.1`，rc.3 待升级后做真实运行时验证。

### Fixed

- **自动化任务列表返回形状**：DSH 0.2.2 的 `ctx.schedule.list()` 返回 `{ items: [...] }`，而组件仍按数组调用 `.find`，导致 `automation_task_update` 报 `(intermediate value).find is not a function`。现在同时兼容数组和 `{ items }`，并补回归测试。

### Tests

- 合计 **120 项测试**；typecheck、build 全绿。

## [0.7.2] - 2026-11-08

### Compatibility

- **预适配 DSH `0.2.2-rc.1`（nightly next）**：开发依赖升级到 0.2.2-rc.1；同步 `cordis@4.1.0`、`schemastery@3.19.0`、`cordis-plugin-group/loader/include@1.1.0`，补齐 `dsh-home-paths` / `dsh-launch-environment`。peer 范围加入 `^0.2.2-rc.1`。当前桌面仍为 `0.2.1-rc.5`，0.2.2-rc.1 待升级后做真实运行时验证。

### Tests

- 合计 **119 项测试**；typecheck、build 全绿。

## [0.7.1] - 2026-11-01

### Compatibility

- **预适配 DSH `0.2.1-rc.5`（nightly next）**：开发依赖与类型升级到 rc.5（含 `dsh-home-paths` / `dsh-launch-environment`），peer 范围保留 `0.2.0-rc.2` / `0.2.1-rc.2` / `0.2.1-rc.3` / `0.2.1-rc.5`。当前桌面仍为 rc.2，rc.5 待升级后做真实运行时验证。

### Added

- **会话内编辑官方自动化任务**：官方 `schedule_*` 工具依赖 preset，当前会话经常没有。新增 `automation_task_list/create/update/delete`，直接调用 Host `ctx.schedule`，按当前会话 id 列/建/改/删任务并自动存盘；配套 system prompt 指引，不再手改 `schedule.json`。

### Tests

- 合计 **119 项测试**。

## [0.6.8] - 2026-10-25

### Compatibility

- **预适配 DSH `0.2.1-rc.3`（nightly next）**：开发依赖与类型升级到 rc.3，peer 范围同时保留 `0.2.0-rc.2` / `0.2.1-rc.2` / `0.2.1-rc.3`；补充 `dsh-scope` / `dsh-brand` / `dsh-session` / `dsh-app-boot` / `dsh-config-editor` rc.3 依赖。当前桌面仍为 rc.2，rc.3 待升级后做真实运行时验证。

### Fixed

- **`set_session_end_action` 导致自动化会话运行失败**：该工具通过原始 `tools.register` 注册，`parameters` 仍是内部字段表，没有顶层 `type: "object"`；严格模型 Provider 收到 `type: null` 后拒绝整个请求。改为标准 object JSON Schema，并补测试固定 `type/required/properties`。
- **DSH 启动认证 cookie 累积（431）**：插件运行时 prune 无法访问 Electron defaultSession 的认证 cookie（日志恒为 `pruned=0`）。新增启动清理器：Start Menu 快捷方式指向 `wscript.exe`，启动前只删除 `127.0.0.1` 的旧 `dsh-auth-*` 并备份，再启动 DSH；不改 `app.asar`，更新不丢。安装脚本与说明见 `scripts/install-dsh-cookie-launcher.ps1` / `docs/dsh-cookie-launcher.md`。

### Tests

- 合计 **112 项测试**。

## [0.6.6] - 2026-10-23

### Added

- **AI 会话后动作全局提示**：右上角固定提示「xx 会话已启用 AI 会话自动重启/关闭」，多会话多张可关闭卡片；只显示 AI 设置的动作，动作执行/清除后消失。提示位于导航栏下方并保留间距，新动作通过 `armedAt` 重新显示。

### Fixed

- **多会话会话后动作重复执行**：多个会话同时设置 restart/close 时，旧实现会各自排队并发起多个重启任务。现在进程级 `dispatching` 锁只允许第一个进入执行阶段的动作，取消其它会话的计时器和状态。
- **Auto review 长会话无法审批**：DSH reviewer 会把整个 `FILTERED_HISTORY` 送进模型，长会话触发 `CONTEXT_WINDOW_EXCEEDED`。`auto-review-fix` 现在只包装 Auto review 的 `llm.stream` 请求：保留 PENDING_ACTION、工程约束和全部人类指令，旧工具调用折叠，图片/超长参数裁剪，历史上限默认 120k 字符；普通对话和翻译请求不受影响。
- **DSH 重启认证 cookie 累积**：DSH 每次随机端口都会在 `127.0.0.1` 下留下新的 `dsh-auth-*`，Chromium 不按端口隔离，30 天后累积到 16 KB 请求头上限并触发 431。新增 `auth-cookie` 组件：Host 路由 + index head 脚本 + 客户端兜底，在每次页面加载时过期所有旧 `dsh-auth-*`，只保留当前 authority 的 cookie。不限制重启，不修改 `app.asar`，DSH 升级不会丢失。

### Tests

- 合计 **112 项测试**。

## [0.6.5] - 2026-10-23

### Added

- **AI 重启判断指引**：为 `set_session_end_action` 增加明确的 WHEN / WHEN NOT 规则，并注册 `plugin:mcviseron-session-end` system prompt 段落：只有本轮修改了 DSH 插件源码 / `lib` / `cordis.patch.yml` / profile loader / 仅启动时读取的配置，且已构建验证时才建议重启；普通项目文件、文档、仅测试、live 设置、EDA/MATLAB/STM32、todo 变更不触发。AI 在最终回复前设置，动作在最终文字显示完后执行。

### Fixed

- **`set_session_end_action` 注册失败**：DSH 的 tool output JSON Schema 不支持在 boolean/string 字段上写 `required: true`；原定义导致整个工具注册被拒，AI 工具列表里根本没有它。改为对象级 `required: ['ok','action','requestedBy','message']`，并补回归测试。
- **会话后动作设置后不触发**：`session/event` 监听注册在嵌套子上下文时收不到 `turn/end`，state 会一直停在 restart 但不会重启；改为注册在 `ctx.root` 并用 effect 清理。新 turn 开始时不再删除动作，而是取消本次计时并在该 turn 结束后重新排队，避免用户追问时把重启静默吞掉。

### Changed

- **会话后动作下拉改用官方原语**：触发按钮/菜单改用 `@deepseek-ai/dsh-client-ui-primitives` 的 `Menu`、`IconChevronDownOutlineRegular` 等组件，列表宽度（144–360px）、行高 34px、13px 字号、图标尺寸、勾选标记与键盘/portal 行为都与「自动审查」下拉一致；加入随动作变化的官方图标（时钟/刷新/关闭/停止）。
- **“关闭”选项改名“不做操作”**：避免与“关闭 DSH / 关闭电脑”混淆；英文为 “No action”。

### Tests

- 合计 **92 项测试**。

## [0.6.4] - 2026-10-23

### Fixed

- **v0.6.3 重启后插件不加载**：宿主 bundle 内联的 CJS `nodemailer` 在 ESM 里触发 `Dynamic require of "events" is not supported`，导致整个 `lib/index.js` 导入失败。为所有 host bundle 注入 `createRequire(import.meta.url)` 的 `require` shim，并在 `build.mjs` 构建后实际 `import()` 一次 `lib/index.js` 作为回归门禁。v0.6.3 的 npm 包已发布且仍含此缺陷，本版覆盖。

## [0.6.3] - 2026-10-22

### Added

- **会话后动作**：输入框左侧「会话后重启」下拉（不做操作 / 重启 DSH / 关闭 DSH / 关闭电脑），默认关闭且每次 DSH 启动重置；最终回复完整显示后执行一次。
- **AI 工具** `set_session_end_action`：AI 可在改完插件后设置重启/关闭 DSH；AI 设置时输入框显示醒目非弹窗提示，关机仅用户可选。
- **重启任务探寻**：会话后重启会等待所有运行中的 agent turn（含等待审批/回答）与后台 job 结束；设置页的重启按钮仍立即执行。
- **邮件联动**：已安装且配置可发送的 `dsh-email-notify` 时，AI 开启动作会复用其 SMTP 配置发送提醒邮件（不修改邮件插件）；可在设置页关闭或改模板。
- **会话后动作设置子页**：启用、渲染等待、AI 邮件提醒、邮件主题/正文模板。
- **圆角下拉菜单**：输入框动作选择器由原生 `select` 改为自绘菜单（14px 菜单卡片、10px 选项圆角、悬停/选中态），避免系统下拉的方角外观。
- 合计 **92 项测试**。

## [0.6.2] - 2026-10-21

### Fixed

- **Todo 守卫更新不顺畅**：新增**阶段完成检测**，从 agent/assistant-stream 的正文/思考中识别「All 46 nets routed」「DRC passes clean」「原理图完成」等完成语句，并用中英文阶段关键词（schematic/原理图、routing/布线、DRC/校验 等）匹配当前 in_progress todo；命中时附一条带可直接发送 todo_write JSON 的定向 notice（每步最多一次）。
- **停滞提醒更可执行**：不再写「请忽略本提醒」；只有一个进行中任务时，notice 直接给出「当前阶段 completed、下一阶段 in_progress」的 payload，模型只需原样发送。
- **含中文引用的英文审查理由漏翻**：旧逻辑只要审查正文里出现**任意** CJK 字符就判定“已经是中文”并跳过翻译，导致夹带用户原话（「这个提示框似乎卡住了？」）或中文路径（`D:\文档\...`）的英文理由整段保持英文。改为**以中文为主**判断（中文字符数 vs 英文词数），这类英文理由会正常追加 `【审查理由 · 中文翻译】`。
- **转手动审批被拒理由回传**：auto-review-fix 在 `approval.request` 返回 `rejected` 且属于 Auto review 时，把自动审查理由（含译文）作为 `plugin:auto-review-fix` notice 附到该工具结果的 `additionalContexts`；AI 下一次能看到被拒理由。DSH 审批面板没有人类理由输入，因此回传的是自动审查理由。
- 合计 **83 项测试**。

## [0.6.1] - 2026-10-19

### Added

- **单一 master 条目 `mcviseron`**：一个 Loader 行挂载 appearance / auto-review-fix / task-guard / restart 四个子组件；包根导出 `lib/index.js` 负责装配。
- **设置子页**：MCviseron 插件分区新增「Auto review 修复」「Todo 守卫」子页；所有开关使用 DSH 官方 `Switch`（`@deepseek-ai/dsh-client-ui-primitives`）。
- **组件配置桥**：设置桥支持 `autoReviewFix.*` / `taskGuard.*` / `restart.*` 嵌套路径，表单修改后自动写入 master 条目 Config。
- **重启**：Windows 任务计划程序创建一次性任务，任务动作直接启动 `DeepSeek Harness.exe`（不经过终端 / `Start-Process`），Host 随后关闭主进程；仅 Windows 桌面版可用。
- **审批翻译**：auto-review-fix 在翻译成功后把 `【审查理由 · 中文翻译】` 追加到 `reason`，使只读取持久 `approval/asked` 事件的邮箱兜底也能收到翻译；`displayReason` 仍保留译文。

### Fixed

- **客户端半区被丢弃**：DSH `client-modules` 只给 Loader 行名称等于包名的条目组合浏览器半区；原四个子路径条目导致整个客户端插件（外观行、设置分区、重启回退）消失。改成单一 `mcviseron` 条目后恢复。
- **外观行位置**：`settings.general.item` 的 order 改为 `10.5`，紧跟在主题「外观」(10) 之后、字体(11) 之前。
- **重启配置引用**：嵌套 Config 的 volatile 引用在传入重启组件前统一 `toPlain()`，并给 `appPath` 加字符串兜底，修复 `override.trim is not a function`。

### Changed

- `cordis.patch.yml` 只插入一个 `mcviseron` 条目（`name: dsh-mcviseron-plugin`），profile 只配置这一条；组件配置位于其 `autoReviewFix` / `taskGuard` / `restart` 子对象。
- 设置命名空间从 `mcviseron-appearance` 改为 `mcviseron`；外观字段仍在 Config 顶层。
- 版本号 `0.6.0` → `0.6.1`（原本地 0.7.0 未发布，不产生 tag）。
- 合计 **75 项测试**。

### Compatibility

- 目标 DSH `0.2.0-rc.2` / `0.2.1-rc.2`；peer 范围 `^0.2.0-rc.2 || ^0.2.1-rc.2`。
- npm 发布工作流：tag 触发、校验 tag/版本、OIDC Trusted Publishing + provenance；`NPM_PUBLISH_ENABLED` 作为总开关。

### Release

- 包名 `dsh-mcviseron-plugin` 在 npmjs 可用；`publishConfig` 指向官方 registry，`prepublishOnly` 执行 `pnpm check`。
- 新增 `.github/workflows/publish.yml` 与 [docs/release.md](docs/release.md)；首次发布手动完成，之后绑定 Trusted Publisher 并设置 `NPM_PUBLISH_ENABLED=true`。

## [0.6.0] - 2026-10-18

### Added

- **一级设置分区「MCviseron 插件」**（`settings.section`，id `mcviseron`，order 115）：
  - **重启**子页：重启 DeepSeek Harness（按钮 + 可用状态 + 应用路径 + 确认）。
  - **组件**子页：列出 appearance / auto-review-fix / task-guard / restart 及各自配置位置。
- 重启入口从「设置 → 通用」的一行移到本分区；外观组件的设置行**保持原位**，没有移动。
- 重启目标解析新增回退：当 Host 运行在 `node.exe` 下时，依次尝试 `argv[0]`、由运行时目录推导的应用 exe；同时页面会显示不可用原因（接口未加载 / 仅桌面版）。

### Changed

- 客户端不再向 `settings.general.item` 注册重启行，改为注册 `settings.section`；`RestartRow.tsx` 由 `SettingsSection.tsx` 取代。
- 版本号 `0.5.0` → `0.6.0`；合计 **71 项测试**。

## [0.5.0] - 2026-10-18

### Added

- **重启组件 `mcviseron-restart`（`dsh-mcviseron-plugin/restart`）**：
  - 「设置 → 通用」新增「重启 DeepSeek Harness」行，确认后重启桌面应用。
  - Host 两条 loopback 接口：`POST /api/dsh-mcviseron/restart/status` 与 `/restart/execute`（要求 `{ confirm: true }`、5 秒防重、loopback + 同源栅栏）。
  - 重启由 detached PowerShell 助手完成：先关闭 Electron 主进程，Host 在 IPC 断开后按官方流程优雅关闭；助手等待主进程与 Host 退出，清除 `ELECTRON_RUN_AS_NODE`（Host 继承了该变量），再启动应用。
  - 仅桌面版可用；`dsh web` 下状态接口返回不可用，设置行自动隐藏。`appPath` 可显式覆盖应用路径。
  - 会中断正在运行的任务（与托盘「退出」提示一致），不修改插件、配置或会话记录。
- 新增 `test/restart.test.ts`（7 项）与重启 Config 测试。

### Notes

- DSH 的托盘菜单由 Electron 主进程的 `lib/main.js` 直接构建（`DesktopTray`），插件运行在独立的 Host 子进程，官方没有提供托盘扩展点，因此以设置行提供等价重启入口；未修改应用文件。
- 合计 **70 项测试**全部通过。

## [0.4.1] - 2026-10-18

### Fixed

- **profile 里 `pnpm install` 后所有本地插件变成「异常 / 包不可用」**：pnpm 在 Windows 上把跨盘符的 `link:D:/...` 依赖写成坏符号链接（`<profile>\D:\...`），DSH 无法解析；插件管理器还会把这些条目从 `dsh.profile.bundles` 中移除。新增 `scripts/repair-profile.mjs`：把所有 `link:` 依赖重建为绝对 junction，并把缺失条目补回 `dsh.profile.bundles`；脚本幂等，可反复运行。
- README / README.en 增加「故障排查」、CONTRIBUTING 增加 Profile 健康检查；本机 profile 已用该脚本修复并恢复 `dsh-mcviseron-plugin`、`dsh-eda-mcp`、`dsh-email-notify`、`dsh-edit-file-workspace` 四个条目。

### Changed

- `package.json` 增加 `repair-profile` 脚本，`files` 纳入 `scripts/`；版本 `0.4.0` → `0.4.1`。

## [0.4.0] - 2026-10-18

### Added

- **Todo 步骤意图检测**（`detectStepIntent`，默认开启）：监听官方 `agent/assistant-stream` 的 `text-delta` / `reasoning-delta`，识别「Now I will …」「Next I will …」「Let me …」「接下来我会 …」「下一步 …」等句式，并与 `pending` todo 做 token / 子串匹配。命中时在 `tools/post-execute` 追加一条**定向建议 notice**，内含可直接发送的 `todo_write` JSON（把下一阶段设为 `in_progress`、当前阶段设为 `completed`）；每条消息最多一次，解析失败/无流/不匹配一律静默跳过，**绝不拒绝或阻塞任务**。
- **Notice 内中文 todo 展示**（`translateTodoContent`，默认开启）：notice 中的英文 todo 标题通过宿主 `llm` 批量翻译为「中文（English）」；按标题缓存（上限 256）、单次超时 `todoTranslationTimeoutMs`（默认 3000ms），失败回退原文。只影响 notice 展示，**不改写模型写入的 todo 列表**。
- notice 增加「todo 内容可以直接用中文书写」提示，引导模型后续直接写中文 todo。
- 新增 `test/task-guard.test.ts` 用例：中英文意图匹配、每步最多一条意图 notice、todo 标题翻译。

### Fixed

- **Auto review 修复组件对中文审查理由重复翻译**：审查正文已含 CJK 字符时直接跳过翻译，审批卡片保持原样；新增回归测试。
- **Todo 停滞提醒在真实 loop 中的每步重置**：`agent/pre-step` 同时重置 `reminderDeliveredThisStep` 与意图去重标记，并清理当前步骤的意图缓冲，避免一条通知之后整轮不再提醒。

### Changed

- 组件更名，避免与官方自动审查插件重名：
  - 条目 id `mcviseron-auto-review` → **`mcviseron-auto-review-fix`**
  - 模块 `dsh-mcviseron-plugin/auto-review` → **`dsh-mcviseron-plugin/auto-review-fix`**
  - 源码目录 `src/auto-review` → `src/auto-review-fix`，构建产物 `lib/auto-review-fix.js`
- `taskGuard` 新增三个字段：`detectStepIntent`、`translateTodoContent`、`todoTranslationTimeoutMs`（entry Config 与组件校验同步）。
- 本机 profile 已把 `mcviseron-auto-review` 条目改为 `mcviseron-auto-review-fix`，并在 `mcviseron-task-guard` 中显式写出三个新字段。
- 版本号 `0.3.0` → `0.4.0`。

### Compatibility

- 目标 DSH `0.2.1-rc.2`；意图检测依赖的 `agent/assistant-stream` 帧格式在该代际为 `{ type: 'chunk', chunk: { type: 'text-delta' | 'reasoning-delta', text } }`，缺失时特性探测为 no-op。
- 合计 **62 项测试**全部通过。

## [0.3.0] - 2026-10-18

### Fixed

- **插件管理器只显示 1 个组件**：0.2.0 把三个组件放进同一个 `mcviseron` 条目，DSH 插件清单按 loader 条目渲染，因此「包含的组件」只有 1 项。本版把组件拆成三个独立的 bundle 条目，插件管理器与插件清单现在分别列出 appearance / auto-review / task-guard，可单独启停与配置。

### Changed

- `cordis.patch.yml` 改为插入三条目：
  - `mcviseron-appearance` → `dsh-mcviseron-plugin/appearance`
  - `mcviseron-auto-review-fix` → `dsh-mcviseron-plugin/auto-review-fix`
  - `mcviseron-task-guard` → `dsh-mcviseron-plugin/task-guard`
- 包新增三个子路径导出与三个 Host 构建产物：`lib/appearance.js`、`lib/auto-review.js`、`lib/task-guard.js`；删除旧的聚合 `lib/index.js`。
- 配置结构从 0.2.0 的嵌套分组（`appearance` / `autoReview` / `taskGuard`）恢复为**每个条目一份扁平 Config**；外观命名空间从 `mcviseron` 改为 `mcviseron-appearance`，设置桥路径恢复为 `['enabled']` 等扁平字段。
- 每个条目在 `apply()` 前用 `toPlain()` 展开 DSH 0.2 的 volatile 配置引用（否则组件会收到引用对象而不是布尔/数字）。
- 版本号 `0.2.0` → `0.3.0`。

### Migration

- 本机 profile 已把单个 `mcviseron` 条目替换为三条目，配置值原样拆开；旧条目不再读取。
- 0.2.0 嵌套配置到 0.3.0 三条目的对应关系见 [docs/migration-from-standalone.md](docs/migration-from-standalone.md#30-从-020-的嵌套配置迁移)。

### Tests

- `test/config.test.ts` 改为分别校验三个条目的 Config；`test/plugin.test.ts` 改为加载三条目验证组合行为；设置桥测试恢复扁平字段。
- 合计 **62 项测试**全部通过。

## [0.2.0] - 2026-10-18

### Added

- **组件化架构**：`src/components/` 下每个组件一个目录，总插件的 profile 条目（id `mcviseron`）一次性装配全部组件；配置改为 `appearance` / `autoReview` / `taskGuard` 三个分组，字段互不冲突。
- **并入 `dsh-auto-review-restart-fix` 0.2.0 的全部功能**（组件 `autoReview`）：
  - 关机预设守卫：根 Cordis fiber 不是 `ACTIVE` 时丢弃 `permissionPresets.set`，整套宿主退出不再把 Auto 会话写成完全访问；包装常驻、与挂载/卸载顺序无关。
  - 审批理由中文译文：只在 `displayReason` 的本地化值末尾追加 `【审查理由 · 中文翻译】`，`reason` 与 `displayReason.en` 一字不改。
  - 会话 provider/model 自动路由或 `translateProvider`/`translateModel` 固定路由；按原文缓存（上限 256）、超时 500–60000ms、失败原样放行。
- **并入 `dsh-task-guard` 1.0.0 的全部功能**（组件 `taskGuard`）：
  - `todo_write` 后还有 pending 但没有 in_progress：建议性 notice（默认不报错）。
  - 连续 N 次工具调用未更新 todo：停滞 notice，支持重复间隔与每 step 去重。
  - 可选 `rejectMissingActive` / `blockAfterCalls` 严格模式。
  - session format v3/v4 source kind 自动选择（`plugin:task-guard` / `plugin`+`plugin`），`include`/`exclude` 通配过滤，`maxListItems` 截断。
- 三组件装配集成测试 `test/plugin.test.ts`（真实 Cordis 上下文 + 假 webServer/settings/approval/permissionPresets/llm）。
- 组件测试移植：`test/auto-review.test.ts`（15）、`test/auto-review-cordis.test.ts`（5）、`test/task-guard.test.ts`（13）、`test/task-guard-cordis.test.ts`（4）、`test/config.test.ts`（6），合计 60 项。

### Changed

- **配置结构迁移**：`enabled` / `lightStart` / `lightEnd` 从顶层移到 `appearance` 分组；`autoReview` 与 `taskGuard` 分组沿用两个独立插件的字段名，可直接搬移。
- 设置桥只暴露 `appearance` 分组，写入路径改为嵌套 `['appearance', field]`；`autoReview` / `taskGuard` 不出现在浏览器接口中。
- `appearance.lightStart` / `lightEnd` 增加 `HH:MM` 模式校验，错误配置在插件加载时被拒绝。
- `Config` 的 `taskGuard.exclude` 显式声明默认值 `todo_write`、`ask_user_question`，避免空数组覆盖组件默认行为。
- 版本号 `0.1.0` → `0.2.0`。

### Compatibility

- 目标 DSH `0.2.1-rc.2`（desktop profile，Web GUI）。peer 范围 `^0.2.0-rc.2 || ^0.2.1-rc.2`。
- 不支持 DSH 0.1.x：0.1 的插件自行注册设置命名空间，与本插件的条目 id 命名空间模型不同。
- 组件内部的接缝均做特性探测：`permissionPresets`、`approval`、`displayReason`、session format v3/v4；缺失时降级为 no-op 或原样放行。

### Migration

- 从 `dsh-auto-review-restart-fix` 与 `dsh-task-guard` 迁移的字段映射、profile 修改和验证清单见 [docs/migration-from-standalone.md](docs/migration-from-standalone.md)。
- 两个旧仓库由维护者废弃；本仓库是唯一维护入口。

### Notes

- 主题状态仍由官方 `ui-theme` 插件持有；本插件按计划调用 `setTheme`，不复制或覆盖 `ui-theme` 的持久化逻辑。
- profile 条目 id 必须为 `mcviseron`（设置命名空间 = 条目 id）。

## [0.1.0] - 2026-10-18

### Added

- **首个组件：外观 · 按时间自动切换深浅色**
  - 在 `settings.general.item` 注册设置行，位置紧跟官方「外观」（order 10）与「字号」（order 11），order 为 12。
  - 默认早间 `08:00`（含）– `23:00`（不含）浅色，其余时间深色。
  - 早间开始/结束时间可自定义（`HH:MM`），支持跨午夜窗口；`start === end` 表示全天浅色。
  - 驱动每 20 秒读取本机时间，在时段变化时调用 `ctx.theme.setTheme`；`visibilitychange` / `focus` 时补一次校准，覆盖休眠唤醒与时钟跳变。
  - 启用、修改时段后立即应用；中途手动切换配色不被抢回，保留到下一个边界。
  - 设置行实时显示当前时段与下次切换时间，并显示保存中/已保存/保存失败状态。
- Host 半边新增 `mcviseron` 设置命名空间（`enabled`、`lightStart`、`lightEnd`，全部 `.volatile()`），并关闭自动生成的设置页。
- 新增两条 loopback 设置桥：`/api/dsh-mcviseron/settings/describe` 与 `/api/dsh-mcviseron/settings/mutate`，带 loopback 地址、Host 头与同源 POST 校验；只接受本命名空间与三个已知字段。
- 中英文案、`test/schedule.test.ts` 时间规则单测、GitHub Actions CI（typecheck + test + build）。
- 总插件骨架：一个 profile 条目（id `mcviseron`）承载后续组件，`src/` 按 Host / client / 共享逻辑分层。
- 新增 DSH 自动化任务「维护 dsh-mcviseron-plugin 对最新 DSH 的兼容性」：每周一 10:00（Asia/Shanghai）检查最新 DSH、升级 peer 范围并修复兼容性 bug；任务 id 与提示词见 [docs/automation-task.md](docs/automation-task.md)。

### Compatibility

- 目标 DSH `0.2.1-rc.2`（desktop profile，Web GUI）。peer 范围 `^0.2.0-rc.2 || ^0.2.1-rc.2`。
- 不支持 DSH 0.1.x：0.1 的插件自行注册设置命名空间，与本插件的条目 id 命名空间模型不同。

### Notes

- 主题状态仍由官方 `ui-theme` 插件持有；本插件按计划调用 `setTheme`，不复制或覆盖 `ui-theme` 的持久化逻辑。
- profile 条目 id 必须为 `mcviseron`（设置命名空间 = 条目 id）。
