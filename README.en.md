# dsh-mcviseron-plugin

English | [中文](README.md)

MCviseron's **master plugin for DeepSeek Harness (DSH)**: one npm package and one `mcviseron` profile entry hosting eight components. DSH `client-modules` only composes a browser half for a Loader row whose name exactly equals the package name, so the master entry must be `dsh-mcviseron-plugin`; components run as sub-plugins and own settings sub-pages. The former `dsh-auto-review-restart-fix` and `dsh-task-guard` are merged here and will be deprecated.

## Components

| Component | Mounted at | What it does |
| --- | --- | --- |
| **Appearance · light/dark by time** | `mcviseron` top-level fields | Adds a settings row below DSH's Appearance row and switches the palette from the local wall clock |
| **Auto-review hardening** | `mcviseron.autoReviewFix` | Stops the whole-Host shutdown from persisting Full access over an Auto session; appends a Chinese translation to the manual-approval prompt |
| **Todo plan guard** | `mcviseron.taskGuard` | Advisory notices (optional hard stop) when multi-stage work stops updating its todo plan |
| **Restart / close DSH** | `mcviseron.restart` | Settings tab plus the sidebar-footer **Restart DSH** shortcut; Windows desktop app or Linux/Web/cloud process (supervisor-exit or detached reexec); see [docs/linux-restart.md](docs/linux-restart.md) |
| **After-session action** | `mcviseron.sessionEnd` | “Restart after session” dropdown in the composer; the AI tool can arm it; restart waits for running tasks |
| **Auth-cookie cleanup** | built in | Expires old `dsh-auth-*` cookies on every page load, keeping only the current one so restarts cannot push the request header to 16 KB |
| **Automation task editing** | built-in tools | `automation_task_list/create/update/delete` call the Host schedule service and persist automatically; see [docs/automation-tasks.md](docs/automation-tasks.md) for API compatibility |
| **Archive-time integration (optional)** | conditional | Shows the Archive time tab only when `@linxin666/dsh-session-archive` is detected; no registration when absent |

> 0.6.1 returns to a **single** `mcviseron` entry: DSH `client-modules` only composes a browser half for an exact package-name Loader row, and subpath rows silently dropped the whole client plugin. Components still run as sub-plugins and expose Auto-review / Todo / session-end / conditional archive-time sub-pages.

### 1. Appearance · light/dark by time

- Default: **08:00 (inclusive) – 23:00 (exclusive) is light**, the rest is dark.
- Editable `HH:MM` window; `start > end` wraps midnight, `start === end` means light all day.
- Local wall clock; re-calibrates within 20 s after a sleeping tab or a clock jump.
- Applied on enabling, on editing the window, and at each boundary; a manual pick in between stays until the next boundary.

### 2. Auto-review hardening

- Drops `permissionPresets.set` writes while the root Cordis fiber is not `ACTIVE`, so a whole-Host shutdown no longer migrates Auto sessions to Full access.
- Bounds the Auto-review context: wraps only the reviewer `llm.stream` call, keeps the pending action, project constraints and every human instruction, compacts old tool calls/images/oversized arguments, and caps history at 120k chars by default. See [docs/auto-review-context.md](docs/auto-review-context.md).
- Appends a `【审查理由 · 中文翻译】` block to the localized `displayReason` and to the audited `reason` (original text stays as the prefix); `displayReason.en` stays byte-identical.
- Translation uses the session's provider/model (or a pinned pair), caches per source string (256 entries), times out after 6 s, and passes the approval through unchanged on any failure.
- A reviewer note that is predominantly Chinese is never translated again; an English note that merely quotes Chinese or contains a Chinese path is still translated.

### 3. Todo plan guard

- A `todo_write` that leaves `pending` work with no `in_progress` task gets an advisory notice (never a tool error by default).
- After N successful tool calls without a todo update, a stale-plan notice follows (default 5, then every 4).
- Delivered through the official `tools/post-execute` `additionalContexts`; no system-prompt section, no user-prompt injection.
- Optional strict modes: `rejectMissingActive`, `blockAfterCalls`.
- Source kind follows the session format: v4 uses `plugin:task-guard`, v3 uses `plugin` + `plugin: 'task-guard'`.
- **Step-intent detection** (`detectStepIntent`): watches the official `agent/assistant-stream` text/reasoning deltas for phrases such as "Now I will …" / "接下来我会 …" and matches them against pending todos. A match adds one targeted, advisory notice per step (with a ready-to-send `todo_write` JSON); a miss, a missing stream, or malformed data is silently skipped and never blocks the task.
- **Chinese todo titles** (`translateTodoContent`): English titles are batch-translated into "中文（English）" and stored; an existing list is migrated on the next turn through a new `todo/write` snapshot. The task panel and notices show Chinese while statuses stay unchanged (cached, 3 s default timeout, original text on failure).

### 4. Restart / close DSH

- Windows desktop: the **Restart / close** tab asks for confirmation and restarts or closes the desktop app.
- Linux / Web / cloud: a plain `dsh web` process uses a detached reexec helper; systemd / Docker / Kubernetes / PID 1 use supervisor-exit (code 75); close exits with code 0 and the deployment policy decides whether it restarts. See [docs/linux-restart.md](docs/linux-restart.md).
- A detached PowerShell helper closes the Electron main process; the Host performs its normal graceful shutdown when its IPC channel disconnects; the helper waits for both processes, clears `ELECTRON_RUN_AS_NODE`, and starts the application again.
- Running tasks are interrupted (same warning as the tray Quit); plugins, settings, and session records are not modified.
- Desktop-only: under `dsh web` the status route reports unavailable and the row hides.
- **Why not a tray item**: DSH builds its tray menu inside the Electron main process (`DesktopTray` in `lib/main.js`); plugins run in the Host child process and DSH exposes no tray extension point. The Settings row is the supported equivalent.

### 5. After-session action

- A **“Restart after session”** dropdown left of the composer: No action / Restart DSH / Close DSH / Shut down PC. It starts with No action on every DSH launch.
- Runs once after the final reply has fully rendered (3 s grace by default); sending a new message during the grace keeps the action and reschedules it to the end of that turn.
- The AI can arm **restart** or **close DSH** through `set_session_end_action` (never shutdown). The composer shows a colored, non-modal reminder; shutdown is user-only.
- **Restart performs a task probe**: it waits while any agent turn (including one waiting for approval/answer) or background job is running, then restarts. Close/shutdown do not wait. **The Settings restart button is not affected** and still runs immediately.
- State is in Host memory and one-shot; it is cleared before launch, so a fresh process, plugin load, or repeated turn/end cannot cause a restart loop.
- **Global arbitration**: the first action that reaches execution sets a process-wide dispatching lock, clears every other session's timer/action, and is the only process action dispatched; two sessions arming restart produce one restart.
- **Global AI notice**: besides the composer reminder, a fixed top-right notice shows "session X enabled AI session auto-restart/close"; multiple sessions render multiple dismissible cards, which disappear when the action runs or is cleared. User-set actions do not show this AI notice.
- **Email link**: if `dsh-email-notify` is installed and configured sendable, arming the action reuses its SMTP settings to send one reminder; the email plugin is not modified. Configure or disable it under Settings → MCviseron plugin → After-session action. See [docs/session-end.md](docs/session-end.md).

### 6. Automation task editing

- The official `schedule_*` tools depend on a preset; this session often does not expose them. `automation_task_*` lists/creates/updates/deletes tasks bound to the current session through `ctx.schedule`.
- Mutations are persisted by the Host Schedule service immediately; no `schedule.json` editing and no restart.

### 7. DSH auth-cookie cleanup

- DSH listens on a new loopback port on every launch, but Chromium stores cookies per host, not per port. Old `dsh-auth-<hash(host:port)>` cookies are never overwritten and eventually push the Cookie header past Node's 16 KB limit (HTTP 431).
- A Host route `POST /api/dsh-mcviseron/auth-cookies/prune` recomputes the current cookie for the request Host, expires every other `dsh-auth-*`, and keeps the current login cookie.
- A head script calls it on every index load, with one client-entry fallback. It does not limit restarts, does not modify `app.asar`, and survives DSH upgrades.
- It never reads or logs cookie values; only loopback same-origin POSTs are accepted, and it sends no expiration headers when the Host or current cookie cannot be resolved.
- If startup already fails with 431, clean the cookie database once; plugins cannot run before authentication. See [docs/auth-cookie.md](docs/auth-cookie.md).

## Settings page

Settings gains a first-level **MCviseron plugin** section (`settings.section`, id `mcviseron`). Components own a tab there when they have a settings surface:

- **Restart**: restart DeepSeek Harness (this component's settings).
- **After-session action**: enable switch, render grace, AI email reminder, subject/body templates.
- **Archive time (conditional)**: shown only when the third-party archive plugin is detected; no registration when absent or disabled.
- **Components**: list the eight components and their configuration surfaces.

The Appearance component is intentionally **not** here — its row stays under General → Appearance. Auto review and Todo guard have editable sub-pages; the Components tab is an overview.

## Install

```bash
# from the profile directory (e.g. ~/.dsh/profiles/desktop)
pnpm add link:D:/Program/DSH-Plugin-Class/dsh-mcviseron-plugin
```

Add `dsh-mcviseron-plugin` to `dsh.profile.bundles` and remove `dsh-auto-review-restart-fix` / `dsh-task-guard`. Restart DSH; the bundled `cordis.patch.yml` inserts one `mcviseron` master entry.

## Configuration

```yaml
- id: mcviseron
  name: dsh-mcviseron-plugin
  config:
    enabled: true
    lightStart: "08:00"
    lightEnd: "23:00"
    autoReviewFix:
      keepPresetGuard: true
      translateApprovalReason: true
      translateTimeoutMs: 6000
      translateMaxChars: 4000
      translateProvider: ""
      translateModel: ""
    taskGuard:
      enabled: true
      locale: zh
      staleAfterCalls: 5
      repeatEveryCalls: 4
      blockAfterCalls: 0
      rejectMissingActive: false
      sourceKind: auto
      maxListItems: 6
    restart:
      enabled: true
      appPath: ""
    sessionEnd:
      enabled: true
      graceMs: 3000
      notifyEmailOnAi: true
      emailSubject: "[DSH session-end action] {{actionText}}"
      emailBody: |-
        The AI requested {{actionText}} after this session.

        Session: {{sessionName}}
        Session ID: {{sessionId}}
        Time: {{time}}
        Reason: {{reason}}
```

Defaults: appearance off / `08:00–23:00`; auto-review both guards on, 6 s, 4000 chars; task-guard on, `zh`, stale at 5 / repeat 4, no blocking, step-intent detection and todo translation on (3 s), excludes `todo_write` and `ask_user_question`; session-end on, 3 s grace, AI email reminder on with reusable `dsh-email-notify` SMTP settings.

`sessionEnd`: `enabled` (boolean, true), `graceMs` (0–15000, 3000), `notifyEmailOnAi` (boolean, true), `emailSubject` / `emailBody` (templates; see `docs/session-end.md`).

## How it works

- `cordis.patch.yml` inserts one `mcviseron` master entry (`name: dsh-mcviseron-plugin`).
- `src/index.ts` mounts the eight components with `ctx.plugin`; each keeps its own `inject` and implementation.
- `src/appearance` owns the two loopback routes (`/api/dsh-mcviseron/settings/describe|mutate`) the browser uses; the browser half lives in `src/client/` and registers the settings section and sub-pages.
- The settings bridge accepts appearance top-level fields and nested `autoReviewFix.*` / `taskGuard.*` / `restart.*` / `sessionEnd.*` paths.
- The master entry and components unwrap DSH 0.2 volatile config references before use.

## Compatibility

| DSH version | Status |
| --- | --- |
| `0.4.0-rc.1` | ✅ next pre-adapted (0.4.0-rc.1 types/deps + 131 tests) |
| `0.3.0-rc.5` | ⚠️ latest, peer-compatible (not separately type/tested) |
| `0.3.0-rc.4` | ✅ current desktop (0.3.0-rc.4 types/deps + 131 tests) |
| `0.3.0-rc.1` | ✅ current desktop (0.3.0-rc.1 types/deps + 131 tests; real runtime verified) |
| `0.2.2-rc.5` | ✅ compatible (rc.5 types/deps + 131 tests) |
| `0.2.2-rc.3` | ✅ compatible (rc.3 types/deps + 131 tests) |
| `0.2.2-rc.1` | ✅ compatible (0.2.2-rc.1 types/deps + 131 tests) |
| `0.2.1-rc.5` | ✅ compatible (rc.5 types/deps + 131 tests) |
| `0.2.1-rc.3` | ✅ compatible (rc.3 types/deps + 131 tests) |
| `0.2.1-rc.2` | ✅ current desktop runtime (131 tests + real Cordis contexts) |
| `0.2.0-rc.x` | ✅ covered by the peer range |
| `0.1.x` | ❌ unsupported (different settings-namespace model) |

## Migration

See [docs/migration-from-standalone.md](docs/migration-from-standalone.md). The old repositories are deprecated by the maintainer; all functionality continues here.

## Development

```bash
pnpm install
pnpm check
```

## Troubleshooting

### After running `pnpm install` in the profile, every local plugin shows "unavailable"

Cause: cross-drive `link:D:/...` dependencies are written by pnpm on Windows as broken relative symlinks (`<profile>\D:\...`). DSH cannot resolve them, and the plugin manager may also drop those entries from `dsh.profile.bundles`.

Fix:

```bash
node scripts/repair-profile.mjs             # default: ~/.dsh/profiles/desktop
node scripts/repair-profile.mjs <profile>   # another profile
```

The script recreates every `link:` dependency as an absolute junction and restores the missing `dsh.profile.bundles` entries; restart DSH afterwards.

Prevention: prefer the DSH plugin manager for local plugins. If you must run `pnpm install` in the profile, run `pnpm repair-profile` right after it and restart.

## License

[Apache-2.0](LICENSE)
