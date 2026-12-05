# 发布 dsh-mcviseron-plugin 到 npm

## 当前状态（2026-12-06）

- 包名 **`dsh-mcviseron-plugin` 当前发布 0.8.5**；0.8.0、0.8.2 未发布，分别由 0.8.1、0.8.3 取代。0.8.5 回退 0.8.4 的 Windows 重启 helper，恢复 Task Scheduler 直接启动逻辑。
- npm 账号 `mcviseron` 已恢复正常，可执行首次手动发布。
- 本机全局 registry 指向 npmmirror，发布时必须显式指定 `--registry=https://registry.npmjs.org/`。
- 首次发布 **v0.6.1 已手动完成**；此后由 `.github/workflows/publish.yml` 通过 OIDC Trusted Publishing 发布，tag 推送即发布。
- **0.8.0、0.8.2 跳过**：0.8.0 的 tag workflow 在 CI 阶段失败，0.8.2 只完成代码/文档准备；两者都未发布，npm 历史中不会出现。

## 版本节奏

- **bug 修复、兼容性、CI、文档**：直接递增 patch（例如 0.8.3 → 0.8.4），修完即打 tag 并发布，不等待用户再次要求。
- **新增功能、破坏性变更**：由用户明确要求后使用 minor/major（例如 0.9.0）。
- 已跳过的版本不在 npm 补发；用下一个版本直接取代。

## 首次发布（账号解冻后）

1. 确认账号恢复与登录：

   ```powershell
   npm whoami --registry=https://registry.npmjs.org/
   ```

2. 在仓库根目录校验并打包：

   ```powershell
   pnpm check
   npm pack --dry-run
   ```

   `prepublishOnly` 也会执行 `pnpm check`。tarball 必须包含：
   `lib/index.js`、`lib/appearance.js`、`lib/auto-review-fix.js`、`lib/task-guard.js`、`lib/restart.js`、`lib/client.js`、`cordis.patch.yml`、`package.json`、`README.md`、`LICENSE`。

3. 发布：

   ```powershell
   npm publish --registry=https://registry.npmjs.org/ --access public
   ```

   - 如果提示 `EOTP`：用验证器 App 的 6 位 OTP，`--otp=<code>`。
   - **不要使用恢复码（recovery code）**：npm 会把它视为安全敏感操作，触发 72 小时只读暂停。
   - 长期方案：创建 **Granular Access Token**（Read and write、Bypass 2FA），写入本机 `.npmrc` 后直接 publish，不再需要 OTP。

4. 如果出现 staged publishing（`0.0.0-stage` 占位）：

   ```powershell
   npx --yes npm@12 publish --access public --registry=https://registry.npmjs.org/ --otp=<code>
   # 或
   npx --yes npm@12 stage list
   npx --yes npm@12 stage approve <stage-id>
   ```

5. 验证并同步国内镜像：

   ```powershell
   npm view dsh-mcviseron-plugin version dist-tags.latest --registry=https://registry.npmjs.org/
   curl.exe -sI https://registry.npmjs.org/dsh-mcviseron-plugin/-/dsh-mcviseron-plugin-0.8.5.tgz | Select-Object -First 1
   curl.exe -X PUT "https://registry.npmmirror.com/-/package/dsh-mcviseron-plugin/syncs"
   ```

## 配置 Trusted Publishing（首次发布成功后）

npmjs.com → `dsh-mcviseron-plugin` → **Settings → Trusted Publisher → GitHub Actions**：

| 字段 | 值 |
| --- | --- |
| Organization/user | `MCviseron` |
| Repository | `dsh-mcviseron-plugin` |
| Workflow filename | `publish.yml` |
| Environment | 留空 |
| Allow npm publish | 勾选 |
| Allow npm dist-tag | 勾选 |

Trusted Publisher 绑定后，**推送 `v*` tag 即直接发布**，不再需要 repository variable。

## 后续发版

1. 更新 `package.json` 版本与 `CHANGELOG.md`（Keep a Changelog）。
2. `pnpm check` 全绿。
3. `git tag vX.Y.Z && git push origin main --tags`。
4. `publish.yml` 会校验 tag 与版本一致、跑测试与构建、检查 tarball 内容，然后通过 OIDC 发布并附带 provenance。

> `workflow_dispatch` 默认只做 `npm pack --dry-run`；要发布当前 `main` 的版本，取消勾选 `dry-run` 再运行。
>
> 最近版本：0.7.8 修复 Linux CI 临时目录；0.8.0/0.8.1 加入 Linux/Web/云重启与关闭并修复 CI；0.8.2 跳过；0.8.3 加入侧边栏重启快捷入口；0.8.5 回退 Windows 重启 helper。

## 回滚与故障

- 发布内容有误：`npm deprecate dsh-mcviseron-plugin@X.Y.Z "reason"`，再发新版本修复；不要直接 `unpublish` 已被使用的版本。
- OIDC 发布失败：检查 npm 包的 Trusted Publisher 配置、workflow 文件名与 tag 是否匹配；回退到 `NPM_TOKEN`（granular token + Bypass 2FA）作为 secret。
- 账号再次被暂停：按 npm 邮件说明处理，暂停期间不要重试发布。
