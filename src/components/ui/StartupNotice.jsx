import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from '@/i18n'
import BrandMark from './BrandMark'

function UpdateIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  )
}

function SparkIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 2 9.5 9.5 2 12l7.5 2.5L12 22l2.5-7.5L22 12l-7.5-2.5L12 2Z" />
    </svg>
  )
}

export default function StartupNotice() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [modal, setModal] = useState(null)
  const [queue, setQueue] = useState([])
  const [showFullChangelog, setShowFullChangelog] = useState(false)

  useEffect(() => {
    let alive = true

    async function loadStartupNotices() {
      const api = window.electronAPI
      if (!api) return

      const versionNotice = await api.appGetVersionNotice?.()
      const updateInfo = await api.appCheckForUpdates?.()
      const [sources, player, onboardingSeen] = await Promise.all([
        api.libraryGetSources?.().catch(() => []),
        api.playerGetConfig?.().catch(() => null),
        api.appGetOnboardingSeen?.().catch(() => false)
      ])
      if (!alive) return

      const nextUpdate = updateInfo?.hasUpdate ? { type: 'update', ...updateInfo } : null
      const legacyDismissed = window.localStorage.getItem('mv-onboarding-dismissed')
      const shouldShowOnboarding = !onboardingSeen && !legacyDismissed && (
        !Array.isArray(sources) || sources.length === 0 || !player?.playerPath
      )
      const onboarding = shouldShowOnboarding ? {
        type: 'onboarding',
        title: 'startup.onboardingTitle',
        highlights: [
          'startup.highlight1',
          'startup.highlight2',
          'startup.highlight3'
        ]
      } : null
      const pending = [nextUpdate, onboarding].filter(Boolean)

      if (versionNotice?.show) {
        setModal({ type: 'version', ...versionNotice })
        setQueue(pending)
      } else if (nextUpdate) {
        setModal(nextUpdate)
        setQueue(onboarding ? [onboarding] : [])
      } else if (onboarding) {
        setModal(onboarding)
      }
    }

    loadStartupNotices().catch(() => {})

    return () => {
      alive = false
    }
  }, [])

  if (!modal) return null

  const isUpdate = modal.type === 'update'
  const isOnboarding = modal.type === 'onboarding'
  const title = isUpdate ? t('startup.updateTitle') : t(modal.title)
  const subtitle = isUpdate
    ? t('startup.updateSubtitle', { current: modal.currentVersion, latest: modal.latestVersion })
    : isOnboarding ? t('startup.onboardingSubtitle') : t('startup.versionSubtitle')
  const items = isUpdate
    ? (modal.body || '').split('\n').filter((line) => /^[-*]\s+/.test(line)).slice(0, 5).map((line) => line.replace(/^[-*]\s+/, ''))
    : modal.highlights || []

  async function close() {
    if (modal.type === 'version') {
      await window.electronAPI?.appMarkVersionNoticeSeen?.(modal.version)
    }
    if (modal.type === 'onboarding') {
      window.localStorage.setItem('mv-onboarding-dismissed', '1')
      await window.electronAPI?.appMarkOnboardingSeen?.()
    }

    if (queue.length) {
      const [next, ...rest] = queue
      setModal(next)
      setQueue(rest)
      setShowFullChangelog(false)
      return
    }

    setModal(null)
    setShowFullChangelog(false)
  }

  async function openDownload() {
    await window.electronAPI?.openExternal?.(modal.assetUrl || modal.url)
    close()
  }

  async function dismissUpdate() {
    await window.electronAPI?.appDismissUpdateVersion?.(modal.latestVersion)
    close()
  }

  function goTo(path) {
    close()
    navigate(path)
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-6 backdrop-blur-md">
      <div className="w-full max-w-[620px] overflow-hidden rounded-[28px] border border-[color:var(--border)] bg-[color:var(--bg-secondary)] shadow-[0_32px_110px_rgba(0,0,0,0.55)]">
        <div className="relative border-b border-[color:var(--border)] bg-[radial-gradient(circle_at_top_left,color-mix(in_srgb,var(--accent)_34%,transparent),transparent_45%),linear-gradient(135deg,rgba(255,255,255,0.08),transparent)] p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-black/20">
              {isUpdate ? <UpdateIcon /> : <BrandMark className="h-9 w-9" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.28em] text-[color:var(--accent)]">
                {isUpdate ? t('startup.updateAvailable') : isOnboarding ? t('startup.firstSteps') : t('startup.installedVersion')}
              </p>
              <h2 className="text-2xl font-semibold text-[color:var(--text-primary)]">{title}</h2>
              <p className="mt-1 text-sm text-[color:var(--text-muted)]">{subtitle}</p>
            </div>
            <button
              type="button"
              onClick={close}
              className="rounded-full border border-white/10 px-3 py-1 text-sm text-[color:var(--text-secondary)] hover:bg-white/10 hover:text-[color:var(--text-primary)]"
            >
              {t('startup.close')}
            </button>
          </div>
        </div>

        <div className="space-y-5 p-6">
          {items.length ? (
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item} className="flex gap-3 rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-card)]/70 p-3 text-sm text-[color:var(--text-secondary)]">
                  <span className="mt-0.5 text-[color:var(--accent)]"><SparkIcon /></span>
                  <span>{t(item)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-card)]/70 p-4 text-sm text-[color:var(--text-secondary)]">
              {t('startup.noItems')}
            </p>
          )}

          {!isUpdate && modal.extra ? (
            <p className="rounded-2xl border border-[color:var(--accent)]/30 bg-[color:var(--accent)]/10 p-4 text-sm text-[color:var(--text-secondary)]">
              {modal.extra}
            </p>
          ) : null}

          {!isUpdate && !isOnboarding && modal.raw ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setShowFullChangelog((value) => !value)}
                className="text-sm font-medium text-[color:var(--accent)] hover:underline"
              >
                {showFullChangelog ? t('startup.hideFullChangelog') : t('startup.showFullChangelog')}
              </button>
              {showFullChangelog ? (
                <pre className="max-h-56 overflow-auto rounded-2xl border border-[color:var(--border)] bg-black/25 p-4 text-xs leading-5 text-[color:var(--text-secondary)]">
                  {modal.raw}
                </pre>
              ) : null}
            </div>
          ) : null}

          {isOnboarding ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <button type="button" onClick={() => goTo('/folders')} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-card)]/70 p-4 text-left text-sm text-[color:var(--text-primary)] hover:border-[color:var(--accent)]">
                {t('startup.addLibrary')}
              </button>
              <button type="button" onClick={() => goTo('/settings')} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-card)]/70 p-4 text-left text-sm text-[color:var(--text-primary)] hover:border-[color:var(--accent)]">
                {t('startup.configurePlayer')}
              </button>
              <button type="button" onClick={() => goTo('/iptv')} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-card)]/70 p-4 text-left text-sm text-[color:var(--text-primary)] hover:border-[color:var(--accent)]">
                {t('startup.addIptv')}
              </button>
            </div>
          ) : null}

          <div className="flex flex-wrap justify-end gap-3">
            {isUpdate ? (
              <button
                type="button"
                onClick={dismissUpdate}
                className="rounded-xl border border-[color:var(--border)] px-4 py-2 text-sm text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-hover)]"
              >
                {t('startup.dontNotifyVersion')}
              </button>
            ) : null}
            <button
              type="button"
              onClick={close}
              className="rounded-xl border border-[color:var(--border)] px-4 py-2 text-sm text-[color:var(--text-primary)] hover:bg-[color:var(--bg-hover)]"
            >
              {isUpdate ? t('startup.notNow') : t('startup.gotIt')}
            </button>
            {isUpdate ? (
              <button
                type="button"
                onClick={openDownload}
                className="rounded-xl bg-[color:var(--accent)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
              >
                {t('startup.downloadInstaller')}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
