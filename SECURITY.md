# Security Policy

## 支持的版本

仅最新发布版本接收安全修复。

## 报告漏洞

请通过 GitHub Security Advisories（仓库 `Security` 页）私密报告，或邮件联系维护者（见 `package.json` 的 `author.email`）。请勿在公开 issue 中披露可利用细节。

## 安全设计

### 网络与凭据

- 插件自身不发起外部网络请求、不读取凭据、不执行命令。
- **Auto review 译文例外（经由宿主）**：开启 `translateApprovalReason` 时，插件会通过 Host 的 `llm` 服务，把审查理由（去掉 `Auto review denied this call:` 前缀后的正文）作为一次短请求发给当前会话的 provider/model，或 `translateProvider`/`translateModel` 指定的模型。请求不携带文件内容或会话记录；可用 `translateApprovalReason: false` 完全关闭。
- 审批译文失败（超时、无 `llm`、无会话路由、无 `displayReason`、模型报错）一律原样放行审批，不会阻塞或改写审计文本。
- **Todo 标题译文（经由宿主）**：开启 `translateTodoContent` 时，`mcviseron-task-guard` 会把待展示的 todo 标题（最多 `maxListItems` 条）通过 Host `llm` 服务批量发给当前会话的 provider/model，用于生成「中文（English）」显示；请求不包含会话记录或文件内容，可按需关闭。译文会写入一条新的 `todo/write` 快照（状态不变），用于任务面板与 notice 显示。

### 设置桥

- 只有外观条目（`mcviseron-appearance`）暴露浏览器接口，两条 loopback 路由：`/api/dsh-mcviseron/settings/describe` 与 `/api/dsh-mcviseron/settings/mutate`。
- 两条接口都执行 loopback 信任栅栏：socket 地址必须是 loopback、`Host` 头必须是 loopback 主机名、存在 `Origin` 时必须与 `Host` 同源、`Sec-Fetch-Site: cross-site` 直接拒绝；`X-Forwarded-For` 从不被信任。
- 写入接口只接受命名空间 `mcviseron-appearance` 与 `enabled` / `lightStart` / `lightEnd` 三个字段，并校验取值类型与 `HH:MM` 格式；请求体上限 8 KiB。
- 设置值始终经过 `normalizeScheduleConfig` 归一化，畸形值回退默认，不会把任意值写入 DSH 设置。
- `mcviseron-auto-review-fix` 与 `mcviseron-task-guard` 的配置不经过浏览器接口，只由 profile 配置（本地文件）维护。

### 重启接口

- 重启组件只注册两条 loopback 接口（`/api/dsh-mcviseron/restart/status|execute`），同样执行 loopback 地址 + Host 头 + 同源校验。
- `execute` 要求 JSON 体 `{ confirm: true }`，并做 5 秒防重；没有确认、跨站或非 loopback 请求一律拒绝。
- 重启会强制关闭 Electron 主进程并重新启动应用，会中断正在运行的任务；`appPath` 只接受显式配置的本地可执行文件路径，插件不会下载或执行远程内容。
- 助手脚本写入系统临时目录并在启动应用后删除；不读取凭据，不访问网络。

### 进程内包装

- Auto review 组件包装 `permissionPresets.set` 与 `approval.request`，只读转发、只追加展示文本；不改变审批决策、不改变预设语义（关机守卫只在根 fiber 非 ACTIVE 时丢弃写入）。
- Todo 守卫只读取 `todo_write` 参数与工具调用计数，默认只追加 notice；`rejectMissingActive` / `blockAfterCalls` 需显式开启才会产生拒绝。
