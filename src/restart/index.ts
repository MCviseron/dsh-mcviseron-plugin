import { execFileSync, spawn } from 'node:child_process'
import { appendFileSync, existsSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { ServerResponse } from 'node:http'
import type { WebRoute } from '@deepseek-ai/dsh-host-webserver'
import z from '@deepseek-ai/schemastery'
import { isLoopbackRequest } from '../loopback.ts'
import { toPlain } from '../volatile.ts'

/**
 * Restart component.
 *
 * DSH's own tray menu is built inside the Electron main process, so a plugin
 * running in the Host child process cannot add a tray item. This component
 * provides the closest supported equivalent: a Settings row that restarts the
 * desktop application, implemented with a detached helper that closes the
 * Electron main process (the Host then shuts down gracefully over its IPC
 * disconnect) and starts the application again.
 */

export const DEFAULT_RESTART_CONFIG = { enabled: true, appPath: '' } as const

export const Config = z.object({
  enabled: z.boolean().default(DEFAULT_RESTART_CONFIG.enabled).volatile(),
  /** Optional explicit application executable; empty derives it from the Host process. */
  appPath: z.string().default(DEFAULT_RESTART_CONFIG.appPath).volatile(),
}).default(DEFAULT_RESTART_CONFIG)

export interface RestartConfig {
  enabled?: boolean
  appPath?: string
}

/** How the Host process is restarted. */
export type RestartMode = 'desktop' | 'reexec' | 'supervisor-exit'

/** A desktop app target or a Linux/Web process target. */
export interface RestartTarget {
  mainPid?: number
  hostPid: number
  exePath: string
  mode?: RestartMode
  argv?: readonly string[]
  cwd?: string
}

/** Loopback endpoints owned by the restart component. */
export const RESTART_API = {
  status: '/api/dsh-mcviseron/restart/status',
  execute: '/api/dsh-mcviseron/restart/execute',
} as const

/**
 * Resolve the desktop application from the Host process.
 *
 * The desktop Host is a child of the Electron main process and is launched
 * through the application executable in Node mode, so `process.execPath` is the
 * app itself. A plain `dsh web` Host runs under node.exe and is not restartable.
 *
 * @param execPath - the Host's `process.execPath`.
 * @param parentPid - the Host's `process.ppid`.
 * @param exists - file-existence probe (injectable for tests).
 * @param override - configured application path.
 * @param argv - the Host's process.argv.
 * @param platform - host platform (injectable for tests).
 * @returns the restart target, or undefined outside the Windows desktop app.
 */
export function resolveRestartTarget(
  execPath: string,
  parentPid: number,
  exists: (path: string) => boolean,
  override = '',
  argv: readonly string[] = [],
  platform: NodeJS.Platform = process.platform,
): RestartTarget | undefined {
  if (platform !== 'win32') {
    return resolveProcessRestartTarget({ platform, execPath, argv: argv.slice(1), cwd: process.cwd() })
  }
  if (!Number.isSafeInteger(parentPid) || parentPid <= 0) return undefined
  const configured = typeof override === 'string' ? override.trim() : ''
  const candidate = configured !== '' ? configured : deriveDesktopAppPath(execPath, argv, exists)
  if (candidate === '' || !exists(candidate)) return undefined
  const name = basename(candidate).toLowerCase()
  if (name === 'node' || name === 'node.exe') return undefined
  return { mainPid: parentPid, hostPid: process.pid, exePath: candidate }
}

/** Options for a Linux/macOS/Web process restart target. */
export interface ProcessRestartOptions {
  platform?: NodeJS.Platform
  execPath?: string
  argv?: readonly string[]
  execArgv?: readonly string[]
  cwd?: string
  pid?: number
  env?: NodeJS.ProcessEnv
  pid1?: boolean
}

/**
 * Resolve the restart target for a Linux/macOS/Web Host.
 *
 * A supervised host (systemd, Docker, Kubernetes, or PID 1) exits and lets its
 * supervisor restart it. A plain CLI process gets a detached helper that waits
 * for the old PID to disappear before starting the same command.
 */
export function resolveProcessRestartTarget(options: ProcessRestartOptions = {}): RestartTarget | undefined {
  const platform = options.platform ?? process.platform
  if (platform === 'win32') return undefined
  const argv = options.argv ?? process.argv.slice(1)
  if (argv.length === 0 || argv[0] === '') return undefined
  const env = options.env ?? process.env
  const override = (env.DSH_MCVISERON_RESTART_MODE ?? '').trim().toLowerCase()
  const supervised = override === 'supervisor-exit' || override === 'exit'
    || (override !== 'reexec' && (
      env.INVOCATION_ID !== undefined
      || env.JOURNAL_STREAM !== undefined
      || env.SYSTEMD_EXEC_PID !== undefined
      || env.KUBERNETES_SERVICE_HOST !== undefined
      || existsSync('/.dockerenv')
      || options.pid1 === true
      || (options.pid ?? process.pid) === 1
    ))
  const nodeArgs = (options.execArgv ?? process.execArgv) as readonly string[]
  return {
    hostPid: options.pid ?? process.pid,
    exePath: options.execPath ?? process.execPath,
    mode: supervised ? 'supervisor-exit' : 'reexec',
    argv: [...nodeArgs, ...argv],
    cwd: options.cwd ?? process.cwd(),
  }
}

/**
 * Derive the desktop application executable when the Host itself runs under a
 * plain node.exe: first `argv[0]`, then the application root recovered from the
 * runtime directory (`<app>\resources\app.asar\dsh`).
 *
 * @param execPath - the Host's `process.execPath`.
 * @param argv - the Host's `process.argv`.
 * @param exists - file-existence probe.
 * @returns the application executable, or the original execPath.
 */
export function deriveDesktopAppPath(
  execPath: string,
  argv: readonly string[],
  exists: (path: string) => boolean,
): string {
  const isNode = (value: string): boolean => /^node(\.exe)?$/i.test(basename(value))
  if (!isNode(execPath)) return execPath
  const argv0 = argv[0] ?? ''
  if (argv0 !== '' && argv0 !== execPath && !isNode(argv0) && exists(argv0)) return argv0
  const runtimeDir = argv[2] ?? ''
  if (runtimeDir === '') return execPath
  const candidate = join(resolve(runtimeDir, '../../..'), 'DeepSeek Harness.exe')
  return exists(candidate) ? candidate : execPath
}

/** Return the effective action mode for a target. */
export function restartMode(target: RestartTarget): RestartMode {
  return target.mode ?? (target.mainPid !== undefined ? 'desktop' : 'reexec')
}

/** One-time task that starts the desktop application directly. */
const RESTART_TASK_NAME = 'DSH-MCviseron-Restart'
const RESTART_DELAY_SECONDS = 6

/** Shared diagnostic log written by the Host around the scheduled restart. */
function restartLogPath(): string {
  return join(tmpdir(), 'dsh-mcviseron-restart.log')
}

/**
 * Build the Task Scheduler registration script. The task ACTION is the desktop
 * executable itself, so the relaunch is not a console/terminal child: the
 * hidden PowerShell only registers the task and exits. Task Scheduler then
 * starts the application directly in the interactive user session.
 * @param target - PIDs and executable captured before shutdown.
 * @param taskName - one-time task name, overwritten on every restart.
 * @param delaySeconds - how long the task waits before starting the application.
 * @returns PowerShell registration script text.
 */
export function makeTaskScript(target: RestartTarget, taskName: string, delaySeconds: number, helperPath = ""): string {
  const quote = (value: string): string => "'" + value.replace(/'/g, "''") + "'"
  return [
    '$user = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name',
    helperPath === ""
      ? `$action = New-ScheduledTaskAction -Execute ${quote(target.exePath)} -WorkingDirectory ${quote(dirname(target.exePath))}`
      : `$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument ${quote('-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + helperPath + '"')} -WorkingDirectory ${quote(dirname(target.exePath))}`,
    `$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddSeconds(${delaySeconds})`,
    '$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited',
    `Register-ScheduledTask -TaskName ${quote(taskName)} -Action $action -Trigger $trigger -Principal $principal -Force | Out-Null`,
    '',
  ].join('\n')
}

function writeRestartLog(message: string): void {
  try {
    appendFileSync(restartLogPath(), new Date().toISOString() + ' ' + message + '\n', 'utf8')
  } catch { /* diagnostics must never break the action */ }
}

const PROCESS_HELPER = [
  "const { spawn } = require('node:child_process')",
  'const [pidText, cwd, exe, ...args] = process.argv.slice(2)',
  'const pid = Number(pidText)',
  'const started = Date.now()',
  'const start = () => {',
  '  try {',
  '    const child = spawn(exe, args, { cwd, detached: true, stdio: "ignore", env: process.env })',
  '    child.unref()',
  '  } catch { /* the supervisor or user will see the failure */ }',
  '}',
  'const timer = setInterval(() => {',
  '  let alive = false',
  '  try { process.kill(pid, 0); alive = true } catch { /* parent is gone */ }',
  '  if (!alive || Date.now() - started > 30_000) { clearInterval(timer); start() }',
  '}, 100)',
  'timer.unref?.()',
].join('\n')

function ensureProcessHelper(): string {
  const path = join(tmpdir(), 'dsh-mcviseron-restart-helper.cjs')
  writeFileSync(path, PROCESS_HELPER, 'utf8')
  return path
}

function launchProcessRestart(target: RestartTarget): void {
  if (target.mode === 'supervisor-exit') {
    writeRestartLog('host: supervised restart requested; exit 75')
    setTimeout(() => process.exit(75), 300)
    return
  }
  try {
    const helper = ensureProcessHelper()
    const args = [helper, String(process.pid), target.cwd ?? process.cwd(), target.exePath, ...(target.argv ?? [])]
    const child = spawn(process.execPath, args, { detached: true, stdio: 'ignore', env: { ...process.env, DSH_MCVISERON_RESTARTED: '1' } })
    child.unref()
    writeRestartLog('host: detached re-exec helper started')
  } catch (error) {
    writeRestartLog('host: re-exec helper failed: ' + (error instanceof Error ? error.message : String(error)))
    throw new Error('cannot start the Linux restart helper', { cause: error })
  }
  setTimeout(() => process.exit(0), 300)
}

/**
 * Schedule the desktop app or Linux/Web process to start again.
 * @param target - resolved desktop or process target.
 */
export function launchRestart(target: RestartTarget): void {
  if (restartMode(target) === 'desktop') launchHelper(target)
  else launchProcessRestart(target)
}

/** Close the desktop app or Host process without relaunching it. */
export function closeDesktop(target?: RestartTarget): void {
  const mainPid = target?.mainPid
  setTimeout(() => {
    try {
      if (mainPid !== undefined && target !== undefined && restartMode(target) === 'desktop') process.kill(mainPid)
      else process.exit(0)
    } catch {
      try { process.exit(0) } catch { /* the host is already gone */ }
    }
  }, 300)
}

/** Build a Task Scheduler helper that waits for old processes before starting the app. */
export function makeRestartHelper(target: RestartTarget, logPath = restartLogPath()): string {
  const quote = (value: string): string => "'" + value.replace(/'/g, "''") + "'"
  return [
    '$ErrorActionPreference = "SilentlyContinue"',
    '$mainPid = ' + String(target.mainPid ?? 0),
    '$hostPid = ' + String(target.hostPid),
    '$deadline = (Get-Date).AddSeconds(30)',
    'while ((Get-Date) -lt $deadline) {',
    '  if (-not (Get-Process -Id $mainPid -ErrorAction SilentlyContinue) -and -not (Get-Process -Id $hostPid -ErrorAction SilentlyContinue)) { break }',
    '  Start-Sleep -Milliseconds 200',
    '}',
    'Start-Sleep -Milliseconds 700',
    'Start-Process -FilePath ' + quote(target.exePath) + ' -WorkingDirectory ' + quote(dirname(target.exePath)) + ' | Out-Null',
    'Add-Content -LiteralPath ' + quote(logPath) + ' -Value ((Get-Date).ToString("o") + " helper: launched " + ' + quote(target.exePath.replace(/'/g, "''")) + ') -Encoding UTF8',
  ].join('\n')
}

/** Register the direct-launch task, then close the Electron main process. */
function launchHelper(target: RestartTarget): void {
  const logFile = restartLogPath()
  let helperPath = ''
  try {
    helperPath = join(tmpdir(), 'dsh-mcviseron-restart-helper.ps1')
    writeFileSync(helperPath, makeRestartHelper(target), 'utf8')
    execFileSync('powershell.exe', [
      '-NoProfile',
      '-NonInteractive',
      '-WindowStyle',
      'Hidden',
      '-Command',
      makeTaskScript(target, RESTART_TASK_NAME, RESTART_DELAY_SECONDS, helperPath),
    ], { windowsHide: true, timeout: 20_000, encoding: 'utf8' })
    appendFileSync(logFile, `${new Date().toISOString()} host: scheduled ${target.exePath} in ${RESTART_DELAY_SECONDS}s\n`, 'utf8')
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    appendFileSync(logFile, `${new Date().toISOString()} host: task registration failed: ${message}\n`, 'utf8')
    throw new Error('cannot schedule the restart task: ' + message, { cause: error })
  }
  const mainPid = target.mainPid
  if (mainPid === undefined) throw new Error('desktop restart target has no main PID')
  setTimeout(() => {
    try {
      process.kill(mainPid)
      appendFileSync(logFile, `${new Date().toISOString()} host: kill sent to ${mainPid}\n`, 'utf8')
    } catch (error) {
      appendFileSync(logFile, `${new Date().toISOString()} host: kill failed: ${error instanceof Error ? error.message : String(error)}\n`, 'utf8')
    }
  }, 700)
}

function json(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(body))
}

async function readJsonBody(req: Parameters<WebRoute['handler']>[0]): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    const buffer = chunk as Buffer
    size += buffer.length
    if (size > 8 * 1024) return undefined
    chunks.push(buffer)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    return undefined
  }
}

/** Injectable faces so route tests never spawn a real restart. */
export interface RestartRouteDeps {
  target: () => RestartTarget | undefined
  launch: (target: RestartTarget) => void
  close?: (target?: RestartTarget) => void
  now?: () => number
}

/**
 * Build the status and execute routes.
 * @param deps - target resolution, launcher, and clock.
 * @returns routes for the Host web server.
 */
export function makeRestartRoutes(deps: RestartRouteDeps): WebRoute[] {
  let lastLaunch = Number.NEGATIVE_INFINITY
  const now = deps.now ?? (() => Date.now())

  const status: WebRoute = {
    kind: 'exact',
    path: RESTART_API.status,
    handler: async (req, res): Promise<void> => {
      try {
        if (req.method !== 'GET' && req.method !== 'POST') return json(res, 405, { ok: false, error: 'method-not-allowed' })
        if (!isLoopbackRequest(req)) return json(res, 403, { ok: false, error: 'forbidden' })
        const target = deps.target()
        json(res, 200, target === undefined
          ? { ok: true, available: false, reason: 'restart-target-unavailable' }
          : { ok: true, available: true, mode: restartMode(target), appPath: target.exePath, mainPid: target.mainPid ?? null })
      } catch (error) {
        json(res, 500, { ok: false, error: error instanceof Error ? error.message : String(error) })
      }
    },
  }

  const execute: WebRoute = {
    kind: 'exact',
    path: RESTART_API.execute,
    handler: async (req, res): Promise<void> => {
      try {
        if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'method-not-allowed' })
        if (!isLoopbackRequest(req)) return json(res, 403, { ok: false, error: 'forbidden' })
        const body = await readJsonBody(req)
        if (body === undefined || typeof body !== 'object' || body === null || (body as { confirm?: unknown }).confirm !== true) {
          return json(res, 400, { ok: false, error: 'confirmation-required' })
        }
        const action = (body as { action?: unknown }).action ?? 'restart'
        if (action !== 'restart' && action !== 'close') return json(res, 400, { ok: false, error: 'action-invalid' })
        const latest = now()
        if (action === 'restart' && latest - lastLaunch < 5000) return json(res, 429, { ok: false, error: 'restart-already-scheduled' })
        const target = deps.target()
        if (action === 'restart' && target === undefined) return json(res, 409, { ok: false, error: 'restart-target-unavailable' })
        if (action === 'restart') deps.launch(target!)
        else (deps.close ?? closeDesktop)(target)
        if (action === 'restart') lastLaunch = latest
        json(res, 200, { ok: true, action, restarting: action === 'restart', closing: action === 'close', mode: target === undefined ? null : restartMode(target) })
      } catch (error) {
        json(res, 500, { ok: false, error: error instanceof Error ? error.message : String(error) })
      }
    },
  }

  return [status, execute]
}

export const inject = ['webServer']

/**
 * Register the restart routes.
 * @param ctx - the component's plugin context.
 * @param config - the entry Config.
 */
export function apply(ctx: Context, config?: RestartConfig): void {
  const plain = (toPlain(config) ?? {}) as RestartConfig
  if (plain.enabled === false) return
  const appPath = typeof plain.appPath === 'string' ? plain.appPath : ''
  const routes = makeRestartRoutes({
    target: () => resolveRestartTarget(process.execPath, process.ppid, existsSync, appPath, process.argv),
    launch: launchRestart,
    close: closeDesktop,
  })
  ctx.effect(() => {
    const disposers = routes.map(route => ctx.webServer.register(route))
    return () => {
      for (const dispose of disposers) dispose()
    }
  }, 'mcviseron-restart: restart routes')
}
