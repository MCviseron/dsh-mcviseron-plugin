import { useEffect, useState } from 'react'
import type { McviseronKey } from './locales.ts'

const STATUS = '/api/dsh-mcviseron/restart/status'
const EXECUTE = '/api/dsh-mcviseron/restart/execute'

interface Props {
  wide?: boolean
  t: (key: McviseronKey) => string
}

/** One sidebar footer action: restart DSH without opening Settings. */
export function SidebarRestartAction({ wide = true, t }: Props) {
  const [available, setAvailable] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const response = await fetch(STATUS, { method: 'GET', cache: 'no-store', credentials: 'same-origin' })
        if (cancelled) return
        if (!response.ok) { setAvailable(false); return }
        const body = await response.json() as { available?: unknown }
        setAvailable(body.available === true)
      } catch {
        if (!cancelled) setAvailable(false)
      }
    })()
    return () => { cancelled = true }
  }, [])

  if (available !== true) return null

  const restart = async (): Promise<void> => {
    if (busy || !window.confirm(t('page.restart.confirm'))) return
    setBusy(true)
    try {
      const response = await fetch(EXECUTE, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ confirm: true, action: 'restart' }),
      })
      if (!response.ok) throw new Error('HTTP ' + String(response.status))
      const body = await response.json() as { ok?: unknown }
      if (body.ok !== true) throw new Error('restart-rejected')
    } catch (error) {
      setBusy(false)
      window.alert(t('page.restart.failed') + ': ' + (error instanceof Error ? error.message : String(error)))
    }
  }

  return (
    <button
      type="button"
      title={t('sidebar.restart')}
      aria-label={t('sidebar.restart')}
      disabled={busy}
      onClick={() => { void restart() }}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: wide ? 'flex-start' : 'center',
        gap: wide ? 8 : 0,
        width: '100%',
        padding: wide ? '8px 12px' : '8px',
        border: 0,
        borderRadius: 8,
        background: 'transparent',
        color: 'inherit',
        cursor: busy ? 'wait' : 'pointer',
        font: 'inherit',
        textAlign: 'left',
        opacity: busy ? 0.6 : 1,
      }}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
        <path d="M13 5.2A5.5 5.5 0 1 0 13.4 10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M13 2.8v3.4H9.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {wide ? <span>{busy ? t('sidebar.restarting') : t('sidebar.restart')}</span> : null}
    </button>
  )
}
