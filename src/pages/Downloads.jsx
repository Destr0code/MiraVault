import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from '@/i18n'
import Spinner from '@/components/ui/Spinner'
import EmptyState from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v10m0 0 4-4m-4 4-4-4M5 20h14" />
    </svg>
  )
}

function formatBytes(bytes) {
  const value = Number(bytes || 0)
  if (value >= 1024 * 1024 * 1024) return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} MB`
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`
  return `${Math.round(value)} B`
}

function formatSpeed(value) {
  return `${formatBytes(value)}/s`
}

function formatEta(seconds, t) {
  const value = Number(seconds || 0)
  if (!Number.isFinite(value) || value <= 0 || value >= 8640000) return t('downloads.noEta')
  const h = Math.floor(value / 3600)
  const m = Math.floor((value % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

function stateLabel(state, t) {
  const keys = {
    downloading: 'downloads.stateDownloading',
    uploading: 'downloads.stateUploading',
    stalledDL: 'downloads.stateStalledDL',
    stalledUP: 'downloads.stateStalledUP',
    pausedDL: 'downloads.statePausedDL',
    pausedUP: 'downloads.statePausedUP',
    checkingDL: 'downloads.stateCheckingDL',
    checkingUP: 'downloads.stateCheckingUP',
    error: 'downloads.stateError',
    missingFiles: 'downloads.stateMissingFiles',
    queuedDL: 'downloads.stateQueuedDL',
    queuedUP: 'downloads.stateQueuedUP',
    metadata: 'downloads.stateMetadata',
    paused: 'downloads.statePaused',
    completed: 'downloads.stateCompleted'
  }
  return keys[state] ? t(keys[state]) : (state || t('downloads.stateUnknown'))
}

function isPaused(state) {
  return state === 'pausedDL' || state === 'pausedUP'
}

function isComplete(torrent) {
  return Number(torrent.progress || 0) >= 1 || torrent.state === 'uploading' || torrent.state === 'stalledUP' || torrent.state === 'pausedUP'
}

const sortOptions = [
  { value: 'downloaded', key: 'downloads.sortDownloaded' },
  { value: 'eta', key: 'downloads.sortEta' },
  { value: 'progress', key: 'downloads.sortProgress' }
]

const providerTypes = [
  { value: 'rss', label: 'RSS' },
  { value: 'torznab', label: 'Torznab' },
  { value: 'json', label: 'JSON' },
  { value: 'folder', key: 'downloads.providerTypeFolder' }
]

const providerQualityFilters = ['all', '4K', '1080p', '720p', 'HDRip']
const providerLanguageFilters = ['all', 'ESP', 'VOSE', 'DUAL', 'ENG']

function getDownloadedBytes(torrent) {
  const completed = Number(torrent.completed || 0)
  if (completed > 0) return completed
  return Math.round(Number(torrent.size || 0) * Number(torrent.progress || 0))
}

function getSortableEta(torrent) {
  const eta = Number(torrent.eta)
  if (!Number.isFinite(eta) || eta <= 0 || eta >= 8640000) return Number.MAX_SAFE_INTEGER
  return eta
}

function TorrentRow({ torrent, onAction }) {
  const { t } = useTranslation()
  const progress = Math.max(0, Math.min(100, Math.round(Number(torrent.progress || 0) * 100)))
  const complete = isComplete(torrent)

  return (
    <article className="rounded-[22px] border border-[color:var(--border)] bg-[color:var(--bg-card)]/55 p-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[color:var(--accent-muted)] text-[color:var(--accent)]">
              <DownloadIcon />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-[color:var(--text-primary)]">{torrent.name}</h3>
              <p className="mt-1 truncate text-xs text-[color:var(--text-muted)]">{torrent.save_path || t('downloads.pathUnavailable')}</p>
            </div>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-black/20">
            <div
              className={['h-full rounded-full', complete ? 'bg-[#4caf6e]' : torrent.state === 'error' ? 'bg-[#e05555]' : 'bg-[color:var(--accent)]'].join(' ')}
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[color:var(--text-secondary)]">
            <span>{progress}%</span>
            <span>{stateLabel(torrent.state, t)}</span>
            <span>{formatSpeed(torrent.dlspeed)}</span>
            <span>{formatEta(torrent.eta, t)}</span>
            <span>{formatBytes(torrent.size)}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {isPaused(torrent.state) ? (
            <button type="button" onClick={() => onAction('resume', torrent)} className="rounded-xl bg-[color:var(--accent)] px-3 py-2 text-xs font-medium text-white">
              {t('downloads.resume')}
            </button>
          ) : (
            <button type="button" onClick={() => onAction('pause', torrent)} className="rounded-xl border border-[color:var(--border)] px-3 py-2 text-xs text-[color:var(--text-primary)] hover:bg-[color:var(--bg-hover)]">
              {t('downloads.pause')}
            </button>
          )}
          <button type="button" onClick={() => onAction('open', torrent)} className="rounded-xl border border-[color:var(--border)] px-3 py-2 text-xs text-[color:var(--text-primary)] hover:bg-[color:var(--bg-hover)]">
            {t('downloads.open')}
          </button>
          {complete ? (
            <button type="button" onClick={() => onAction('import', torrent)} className="rounded-xl border border-[#1f8b58]/40 px-3 py-2 text-xs text-[#84d49c] hover:bg-[#1f8b58]/15">
              {t('downloads.import')}
            </button>
          ) : null}
          <button type="button" onClick={() => onAction('delete', torrent)} className="rounded-xl border border-[#e05555]/35 px-3 py-2 text-xs text-[#e05555] hover:bg-[#e05555]/10">
            {t('downloads.delete')}
          </button>
        </div>
      </div>
    </article>
  )
}

function ProviderResultRow({ item, onDownload }) {
  const { t } = useTranslation()
  return (
    <article className="rounded-2xl border border-[color:var(--border)] bg-black/10 p-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-[color:var(--text-primary)]">{item.title}</h3>
            {item.quality ? <span className="rounded-full bg-[color:var(--accent-muted)] px-2 py-1 text-[10px] text-[color:var(--accent)]">{item.quality}</span> : null}
            {item.language ? <span className="rounded-full bg-black/20 px-2 py-1 text-[10px] text-[color:var(--text-secondary)]">{item.language}</span> : null}
          </div>
          <p className="mt-1 text-xs text-[color:var(--text-muted)]">
            {item.providerName} - {item.size ? formatBytes(item.size) : t('downloads.sizeUnknown')} - {t('downloads.seeders', { count: item.seeders || 0 })}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onDownload(item)}
          className="rounded-xl bg-[color:var(--accent)] px-4 py-2 text-xs font-medium text-white"
        >
          {t('downloads.download')}
        </button>
      </div>
    </article>
  )
}

export default function Downloads() {
  const { t } = useTranslation()
  const { show } = useToast()
  const [activeEngine, setActiveEngine] = useState('webtorrent')
  const [config, setConfig] = useState({
    url: 'http://localhost:8080',
    username: 'admin',
    password: 'admin123',
    seriesDownloadPath: ''
  })
  const [webConfig, setWebConfig] = useState({ downloadPath: '' })
  const [engine, setEngine] = useState({ engine: 'webtorrent', ok: false })
  const [status, setStatus] = useState({ ok: false, checking: true, error: '' })
  const [torrents, setTorrents] = useState([])
  const [transfer, setTransfer] = useState(null)
  const [magnetOrUrl, setMagnetOrUrl] = useState('')
  const [torrentFiles, setTorrentFiles] = useState([])
  const [savePath, setSavePath] = useState('')
  const [adding, setAdding] = useState(false)
  const [sortBy, setSortBy] = useState('progress')
  const [sortDirection, setSortDirection] = useState('desc')
  const [providers, setProviders] = useState([])
  const [providerDraft, setProviderDraft] = useState({ name: '', type: 'rss', url: '', apiKey: '', enabled: true })
  const [providerQuery, setProviderQuery] = useState('')
  const [providerResults, setProviderResults] = useState([])
  const [providerQuality, setProviderQuality] = useState('all')
  const [providerLanguage, setProviderLanguage] = useState('all')
  const [providerMinSeeds, setProviderMinSeeds] = useState('')
  const [providerMaxSizeGb, setProviderMaxSizeGb] = useState('')
  const [providerSearching, setProviderSearching] = useState(false)

  const stats = useMemo(() => {
    const active = torrents.filter((torrent) => !isComplete(torrent) && !isPaused(torrent.state)).length
    const completed = torrents.filter(isComplete).length
    return {
      active,
      completed,
      total: torrents.length,
      speed: transfer?.dl_info_speed || torrents.reduce((sum, torrent) => sum + Number(torrent.dlspeed || 0), 0)
    }
  }, [torrents, transfer])

  const sortedTorrents = useMemo(() => {
    const direction = sortDirection === 'asc' ? 1 : -1
    return [...torrents].sort((a, b) => {
      let left = 0
      let right = 0

      if (sortBy === 'downloaded') {
        left = getDownloadedBytes(a)
        right = getDownloadedBytes(b)
      } else if (sortBy === 'eta') {
        left = getSortableEta(a)
        right = getSortableEta(b)
      } else {
        left = Number(a.progress || 0)
        right = Number(b.progress || 0)
      }

      if (left === right) return String(a.name || '').localeCompare(String(b.name || ''))
      return (left - right) * direction
    })
  }, [torrents, sortBy, sortDirection])

  const filteredProviderResults = useMemo(() => {
    const minSeeds = Number(providerMinSeeds)
    const maxSizeBytes = Number(providerMaxSizeGb) > 0 ? Number(providerMaxSizeGb) * 1024 * 1024 * 1024 : 0

    return providerResults.filter((item) => {
      const itemQuality = String(item.quality || '').toLowerCase()
      const itemLanguage = String(item.language || '').toLowerCase()
      const matchesQuality = providerQuality === 'all' || itemQuality === providerQuality.toLowerCase()
      const matchesLanguage = providerLanguage === 'all' || itemLanguage === providerLanguage.toLowerCase()
      const matchesSeeds = !Number.isFinite(minSeeds) || minSeeds <= 0 || Number(item.seeders || 0) >= minSeeds
      const matchesSize = !maxSizeBytes || !item.size || Number(item.size || 0) <= maxSizeBytes
      return matchesQuality && matchesLanguage && matchesSeeds && matchesSize
    })
  }, [providerLanguage, providerMaxSizeGb, providerMinSeeds, providerQuality, providerResults])

  function handleSort(nextSortBy) {
    if (nextSortBy === sortBy) {
      setSortDirection((current) => current === 'asc' ? 'desc' : 'asc')
      return
    }

    setSortBy(nextSortBy)
    setSortDirection(nextSortBy === 'eta' ? 'asc' : 'desc')
  }

  async function loadConfig() {
    const data = await window.electronAPI?.torrentGetConfig?.()
    if (data?.engine) setActiveEngine(data.engine)
    if (data?.qbittorrent) setConfig(data.qbittorrent)
    if (data?.webtorrent) setWebConfig(data.webtorrent)
    const engineStatus = await window.electronAPI?.torrentEngineStatus?.()
    if (engineStatus) setEngine(engineStatus)
  }

  async function loadProviders() {
    const items = await window.electronAPI?.torrentProvidersList?.()
    setProviders(Array.isArray(items) ? items : [])
  }

  async function testConnection(showToast = false) {
    setStatus((current) => ({ ...current, checking: true }))
    const result = await window.electronAPI?.torrentPing?.()
    setStatus({ ok: Boolean(result?.ok), checking: false, error: result?.error || '', version: result?.version || '' })
    if (showToast) show(result?.ok ? t('downloads.engineAvailable') : result?.error || t('downloads.noConnectionShort'), result?.ok ? 'success' : 'error')
    return result
  }

  async function loadTorrents() {
    const [items, transferInfo] = await Promise.all([
      window.electronAPI?.torrentList?.('all'),
      window.electronAPI?.torrentTransferInfo?.()
    ])
    setTorrents(Array.isArray(items) ? items : [])
    setTransfer(transferInfo || null)
  }

  useEffect(() => {
    loadConfig()
    loadProviders()
    testConnection(false).then((result) => {
      if (result?.ok) loadTorrents()
    })

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        testConnection(false).then((result) => {
          if (result?.ok) loadTorrents()
        })
      }
    }, 2500)

    return () => window.clearInterval(interval)
  }, [])

  async function saveConfig() {
    const next = await window.electronAPI?.torrentSetConfig?.({
      engine: activeEngine,
      qbittorrent: config,
      webtorrent: webConfig
    })
    if (next?.engine) setActiveEngine(next.engine)
    if (next?.qbittorrent) setConfig(next.qbittorrent)
    if (next?.webtorrent) setWebConfig(next.webtorrent)
    const engineStatus = await window.electronAPI?.torrentEngineStatus?.()
    if (engineStatus) setEngine(engineStatus)
    await testConnection(true)
  }

  async function chooseEngine(nextEngine) {
    const next = await window.electronAPI?.torrentSetConfig?.({
      engine: nextEngine,
      qbittorrent: config,
      webtorrent: webConfig
    })
    if (next?.engine) setActiveEngine(next.engine)
    if (next?.qbittorrent) setConfig(next.qbittorrent)
    if (next?.webtorrent) setWebConfig(next.webtorrent)
    const engineStatus = await window.electronAPI?.torrentEngineStatus?.()
    if (engineStatus) setEngine(engineStatus)
    await testConnection(true)
    await loadTorrents()
  }

  async function selectFolder() {
    const selected = await window.electronAPI?.selectFolder?.()
    if (selected) setSavePath(selected)
  }

  async function selectProviderFolder() {
    const selected = await window.electronAPI?.selectFolder?.()
    if (selected) setProviderDraft((current) => ({ ...current, url: selected }))
  }

  async function selectSeriesFolder() {
    const selected = await window.electronAPI?.selectFolder?.()
    if (selected) setConfig((current) => ({ ...current, seriesDownloadPath: selected }))
  }

  async function selectTorrentFiles() {
    const selected = await window.electronAPI?.selectTorrentFiles?.()
    if (Array.isArray(selected) && selected.length > 0) {
      setTorrentFiles((current) => Array.from(new Set([...current, ...selected])))
    }
  }

  async function addTorrent() {
    setAdding(true)
    const result = await window.electronAPI?.torrentAdd?.({ magnetOrUrl, torrentFiles, savePath })
    setAdding(false)
    if (!result?.ok) {
      show(result?.error || t('downloads.couldNotAddTorrent'), 'error')
      return
    }
    setMagnetOrUrl('')
    setTorrentFiles([])
    if (result.matched?.type === 'series-root') {
      show(t('downloads.torrentToSeries'), 'success')
    } else if (result.matched) {
      show(t('downloads.torrentToTitle', { title: result.matched.title }), 'success')
    } else if (result.savePath) {
      show(t('downloads.torrentToSelected'), 'success')
    } else {
      show(activeEngine === 'webtorrent' ? t('downloads.torrentToWebtorrent') : t('downloads.torrentToQbittorrent'), 'success')
    }
    await loadTorrents()
  }

  async function saveProvider() {
    if (!providerDraft.name.trim()) {
      show(t('downloads.sourceNameRequired'), 'error')
      return
    }
    if (!providerDraft.url.trim()) {
      show(t('downloads.sourceUrlRequired'), 'error')
      return
    }
    try {
      const next = await window.electronAPI?.torrentProvidersSave?.(providerDraft)
      setProviders(Array.isArray(next) ? next : [])
      setProviderDraft({ name: '', type: 'rss', url: '', apiKey: '', enabled: true })
      show(t('downloads.sourceSaved'), 'success')
    } catch (error) {
      show(error.message || t('downloads.couldNotSaveSource'), 'error')
    }
  }

  async function deleteProvider(provider) {
    if (!window.confirm(t('downloads.deleteSourceConfirm', { name: provider.name }))) return
    const next = await window.electronAPI?.torrentProvidersDelete?.(provider.id)
    setProviders(Array.isArray(next) ? next : [])
    show(t('downloads.sourceDeleted'), 'info')
  }

  async function testProvider(provider) {
    const result = await window.electronAPI?.torrentProvidersTest?.(provider.id)
    show(result?.ok ? t('downloads.sourceAvailable', { count: result.count || 0 }) : result?.error || t('downloads.sourceNotResponding'), result?.ok ? 'success' : 'error')
  }

  async function searchProviders() {
    setProviderSearching(true)
    try {
      const items = await window.electronAPI?.torrentProvidersSearch?.({ query: providerQuery })
      setProviderResults(Array.isArray(items) ? items : [])
      if (!Array.isArray(items) || items.length === 0) show(t('downloads.noResultsInSources'), 'info')
    } catch (error) {
      show(error.message || t('downloads.couldNotSearchSources'), 'error')
    } finally {
      setProviderSearching(false)
    }
  }

  async function downloadProviderResult(item) {
    const source = item.magnetUrl || item.downloadUrl || item.torrentUrl
    if (!source) {
      show(t('downloads.noDownloadLink'), 'error')
      return
    }

    setAdding(true)
    const payload = source.toLowerCase().endsWith('.torrent') && !/^https?:\/\//i.test(source)
      ? { torrentFiles: [source], savePath }
      : { magnetOrUrl: source, savePath }
    const result = await window.electronAPI?.torrentAdd?.(payload)
    setAdding(false)
    show(result?.ok ? t('downloads.resultSent') : result?.error || t('downloads.couldNotAddTorrent'), result?.ok ? 'success' : 'error')
    if (result?.ok) await loadTorrents()
  }

  async function handleAction(action, torrent) {
    if (action === 'pause') await window.electronAPI?.torrentPause?.(torrent.hash)
    if (action === 'resume') await window.electronAPI?.torrentResume?.(torrent.hash)
    if (action === 'open') {
      const result = await window.electronAPI?.torrentOpenContent?.(torrent)
      if (!result?.ok) show(result?.error || t('downloads.couldNotOpenFolder'), 'error')
    }
    if (action === 'import') {
      const result = await window.electronAPI?.torrentImportContent?.(torrent)
      show(result?.ok ? t('downloads.contentImported') : result?.error || t('downloads.couldNotImport'), result?.ok ? 'success' : 'error')
    }
    if (action === 'delete') {
      const deleteFiles = window.confirm(t('downloads.deleteFilesConfirm'))
      const result = await window.electronAPI?.torrentDelete?.({ hash: torrent.hash, deleteFiles })
      if (!result?.ok) show(result?.error || t('downloads.couldNotDelete'), 'error')
    }
    await loadTorrents()
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.32em] text-[color:var(--text-muted)]">{t('downloads.eyebrow')}</p>
          <h1 className="mt-2 text-4xl font-semibold text-[color:var(--text-primary)]">{t('downloads.title')}</h1>
          <p className="mt-2 max-w-2xl text-sm text-[color:var(--text-secondary)]">
            {t('downloads.description')}
          </p>
        </div>
        <div className={['rounded-full px-4 py-2 text-sm', status.ok ? 'bg-[#1f8b58]/20 text-[#84d49c]' : 'bg-[#e05555]/15 text-[#e05555]'].join(' ')}>
          {status.checking ? t('downloads.checking') : status.ok ? t('downloads.connected', { version: status.version || '' }) : t('downloads.noConnection')}
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-4">
        <div className="rounded-[22px] border border-[color:var(--border)] bg-[color:var(--bg-card)]/55 p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('downloads.speed')}</p>
          <p className="mt-3 text-xl font-semibold text-[color:var(--text-primary)]">{formatSpeed(stats.speed)}</p>
        </div>
        <div className="rounded-[22px] border border-[color:var(--border)] bg-[color:var(--bg-card)]/55 p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('downloads.active')}</p>
          <p className="mt-3 text-xl font-semibold text-[color:var(--text-primary)]">{stats.active}</p>
        </div>
        <div className="rounded-[22px] border border-[color:var(--border)] bg-[color:var(--bg-card)]/55 p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('downloads.completed')}</p>
          <p className="mt-3 text-xl font-semibold text-[color:var(--text-primary)]">{stats.completed}</p>
        </div>
        <div className="rounded-[22px] border border-[color:var(--border)] bg-[color:var(--bg-card)]/55 p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('downloads.total')}</p>
          <p className="mt-3 text-xl font-semibold text-[color:var(--text-primary)]">{stats.total}</p>
        </div>
      </section>

      <section className="rounded-[24px] border border-[color:var(--border)] bg-[color:var(--bg-card)]/45 p-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-[color:var(--text-primary)]">{t('downloads.engine')}</h2>
            <p className="mt-1 text-sm text-[color:var(--text-secondary)]">{t('downloads.engineDescription')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => chooseEngine('webtorrent')}
              className={['rounded-xl px-4 py-2 text-sm', activeEngine === 'webtorrent' ? 'bg-[color:var(--accent)] text-white' : 'border border-[color:var(--border)] text-[color:var(--text-primary)]'].join(' ')}
            >
              WebTorrent
            </button>
            <button
              type="button"
              onClick={() => chooseEngine('qbittorrent')}
              className={['rounded-xl px-4 py-2 text-sm', activeEngine === 'qbittorrent' ? 'bg-[color:var(--accent)] text-white' : 'border border-[color:var(--border)] text-[color:var(--text-primary)]'].join(' ')}
            >
              qBittorrent
            </button>
          </div>
        </div>

        {activeEngine === 'qbittorrent' ? (
          <div className="mt-4 grid gap-3 xl:grid-cols-[minmax(0,1.4fr)_160px_160px_auto_auto]">
            <input
              value={config.url}
              onChange={(event) => setConfig((current) => ({ ...current, url: event.target.value }))}
              className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]"
            />
            <input value={config.username} onChange={(event) => setConfig((current) => ({ ...current, username: event.target.value }))} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]" />
            <input type="password" value={config.password} onChange={(event) => setConfig((current) => ({ ...current, password: event.target.value }))} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]" />
            <button type="button" onClick={saveConfig} className="rounded-xl bg-[color:var(--accent)] px-4 py-3 text-sm font-medium text-white">{t('downloads.save')}</button>
            <button type="button" onClick={() => testConnection(true)} className="rounded-xl border border-[color:var(--border)] px-4 py-3 text-sm text-[color:var(--text-primary)] hover:bg-[color:var(--bg-hover)]">{t('downloads.test')}</button>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto]">
            <input
              value={webConfig.downloadPath || ''}
              onChange={(event) => setWebConfig((current) => ({ ...current, downloadPath: event.target.value }))}
              placeholder={t('downloads.webtorrentPathPlaceholder')}
              className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]"
            />
            <button type="button" onClick={saveConfig} className="rounded-xl bg-[color:var(--accent)] px-4 py-3 text-sm font-medium text-white">{t('downloads.save')}</button>
          </div>
        )}
        <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto]">
          <label className="sr-only" htmlFor="series-download-path">{t('downloads.seriesRootLabel')}</label>
          <input
            id="series-download-path"
            value={config.seriesDownloadPath || ''}
            onChange={(event) => setConfig((current) => ({ ...current, seriesDownloadPath: event.target.value }))}
            placeholder={t('downloads.seriesRootPlaceholder')}
            className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]"
          />
          <button type="button" onClick={selectSeriesFolder} className="rounded-xl border border-[color:var(--border)] px-4 py-3 text-sm text-[color:var(--text-primary)] hover:bg-[color:var(--bg-hover)]">{t('downloads.seriesFolderBtn')}</button>
        </div>
        <p className="mt-2 text-xs text-[color:var(--text-muted)]">
          {t('downloads.seriesNote')}
        </p>
      </section>

      <section className="rounded-[24px] border border-[#d6a84f]/35 bg-[#d6a84f]/10 p-5">
        <h2 className="text-lg font-semibold text-[color:var(--text-primary)]">{t('downloads.sourcesTitle')}</h2>
        <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
          {t('downloads.sourcesDescription')}
        </p>
      </section>

      <section className="rounded-[24px] border border-[color:var(--border)] bg-[color:var(--bg-card)]/45 p-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-[color:var(--text-primary)]">{t('downloads.providersTitle')}</h2>
            <p className="mt-1 text-sm text-[color:var(--text-secondary)]">{t('downloads.providersDescription')}</p>
          </div>
          <button type="button" onClick={searchProviders} disabled={providerSearching || providers.length === 0} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[color:var(--accent)] px-4 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50">
            {providerSearching ? <Spinner size="sm" /> : null}
            {t('downloads.search')}
          </button>
        </div>

        <div className="mt-4 grid gap-3 xl:grid-cols-[1fr_150px_1.5fr_1fr_auto]">
          <input value={providerDraft.name} onChange={(event) => setProviderDraft((current) => ({ ...current, name: event.target.value }))} placeholder={t('downloads.providerNamePlaceholder')} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]" />
          <select value={providerDraft.type} onChange={(event) => setProviderDraft((current) => ({ ...current, type: event.target.value }))} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]">
            {providerTypes.map((type) => <option key={type.value} value={type.value}>{type.key ? t(type.key) : type.label}</option>)}
          </select>
          <input
            value={providerDraft.url}
            onChange={(event) => setProviderDraft((current) => ({ ...current, url: event.target.value }))}
            placeholder={providerDraft.type === 'folder' ? t('downloads.providerFolderPlaceholder') : t('downloads.providerUrlPlaceholder')}
            className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]"
          />
          <input value={providerDraft.apiKey} onChange={(event) => setProviderDraft((current) => ({ ...current, apiKey: event.target.value }))} placeholder={t('downloads.apiKeyPlaceholder')} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]" />
          <button type="button" onClick={saveProvider} className="rounded-xl bg-[color:var(--accent)] px-4 py-3 text-sm font-medium text-white">{t('downloads.save')}</button>
        </div>
        {providerDraft.type === 'folder' ? (
          <button type="button" onClick={selectProviderFolder} className="mt-3 rounded-xl border border-[color:var(--border)] px-4 py-2 text-sm text-[color:var(--text-primary)] hover:bg-[color:var(--bg-hover)]">{t('downloads.selectFolder')}</button>
        ) : null}

        <div className="mt-4 grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto]">
          <input value={providerQuery} onChange={(event) => setProviderQuery(event.target.value)} placeholder={t('downloads.searchPlaceholder')} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]" />
          <button type="button" onClick={searchProviders} disabled={providerSearching || providers.length === 0} className="rounded-xl border border-[color:var(--border)] px-4 py-3 text-sm text-[color:var(--text-primary)] hover:bg-[color:var(--bg-hover)] disabled:opacity-50">{t('downloads.searchSources')}</button>
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <select value={providerQuality} onChange={(event) => setProviderQuality(event.target.value)} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]">
            {providerQualityFilters.map((quality) => <option key={quality} value={quality}>{quality === 'all' ? t('downloads.allQualities') : quality}</option>)}
          </select>
          <select value={providerLanguage} onChange={(event) => setProviderLanguage(event.target.value)} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]">
            {providerLanguageFilters.map((language) => <option key={language} value={language}>{language === 'all' ? t('downloads.allLanguages') : language}</option>)}
          </select>
          <input
            type="number"
            min="0"
            value={providerMinSeeds}
            onChange={(event) => setProviderMinSeeds(event.target.value)}
            placeholder={t('downloads.minSeedsPlaceholder')}
            className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]"
          />
          <input
            type="number"
            min="0"
            step="0.1"
            value={providerMaxSizeGb}
            onChange={(event) => setProviderMaxSizeGb(event.target.value)}
            placeholder={t('downloads.maxSizePlaceholder')}
            className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]"
          />
        </div>

        {providers.length > 0 ? (
          <div className="mt-4 grid gap-3">
            {providers.map((provider) => (
              <div key={provider.id} className="flex flex-col gap-3 rounded-2xl border border-[color:var(--border)] bg-black/10 p-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-[color:var(--text-primary)]">{provider.name} <span className="text-xs uppercase text-[color:var(--text-muted)]">({provider.type})</span></p>
                  <p className="mt-1 truncate text-xs text-[color:var(--text-muted)]">{provider.url}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => testProvider(provider)} className="rounded-xl border border-[color:var(--border)] px-3 py-2 text-xs text-[color:var(--text-primary)] hover:bg-[color:var(--bg-hover)]">{t('downloads.testProvider')}</button>
                  <button type="button" onClick={() => deleteProvider(provider)} className="rounded-xl border border-[#e05555]/35 px-3 py-2 text-xs text-[#e05555] hover:bg-[#e05555]/10">{t('downloads.deleteProvider')}</button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-[color:var(--text-muted)]">{t('downloads.noProviders')}</p>
        )}

        {providerResults.length > 0 ? (
          <div className="mt-5 space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-[color:var(--text-muted)]">
              {t('downloads.results', { shown: filteredProviderResults.length, total: providerResults.length })}
            </h3>
            {filteredProviderResults.map((item) => (
              <ProviderResultRow key={`${item.providerId}-${item.id}`} item={item} onDownload={downloadProviderResult} />
            ))}
            {filteredProviderResults.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[color:var(--border)] px-4 py-6 text-center text-sm text-[color:var(--text-muted)]">
                {t('downloads.noFilterResults')}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="rounded-[24px] border border-[color:var(--border)] bg-[color:var(--bg-card)]/45 p-5">
        <h2 className="text-xl font-semibold text-[color:var(--text-primary)]">{t('downloads.addTorrent')}</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={selectTorrentFiles}
            className="rounded-xl border border-[color:var(--border)] px-4 py-2 text-sm text-[color:var(--text-primary)] hover:bg-[color:var(--bg-hover)]"
          >
            {t('downloads.selectTorrent')}
          </button>
          {torrentFiles.length > 0 ? (
            <button
              type="button"
              onClick={() => setTorrentFiles([])}
              className="rounded-xl border border-[#e05555]/35 px-4 py-2 text-sm text-[#e05555] hover:bg-[#e05555]/10"
            >
              {t('downloads.clearFiles')}
            </button>
          ) : null}
        </div>
        {torrentFiles.length > 0 ? (
          <div className="mt-3 space-y-2 rounded-2xl border border-[color:var(--border)] bg-black/10 p-3">
            {torrentFiles.map((filePath) => (
              <div key={filePath} className="flex items-center justify-between gap-3 text-xs text-[color:var(--text-secondary)]">
                <span className="min-w-0 truncate">{filePath}</span>
                <button
                  type="button"
                  onClick={() => setTorrentFiles((current) => current.filter((entry) => entry !== filePath))}
                  className="shrink-0 rounded-lg px-2 py-1 text-[#e05555] hover:bg-[#e05555]/10"
                >
                  {t('downloads.remove')}
                </button>
              </div>
            ))}
          </div>
        ) : null}
        <textarea
          value={magnetOrUrl}
          onChange={(event) => setMagnetOrUrl(event.target.value)}
          rows={4}
          placeholder={t('downloads.magnetPlaceholder')}
          className="mt-4 w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]"
        />
        <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto_auto]">
          <input
            value={savePath}
            onChange={(event) => setSavePath(event.target.value)}
            placeholder={t('downloads.savePathPlaceholder')}
            className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]"
          />
          <button type="button" onClick={selectFolder} className="rounded-xl border border-[color:var(--border)] px-4 py-3 text-sm text-[color:var(--text-primary)] hover:bg-[color:var(--bg-hover)]">{t('downloads.folder')}</button>
          <button type="button" onClick={addTorrent} disabled={adding || (!magnetOrUrl.trim() && torrentFiles.length === 0)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[color:var(--accent)] px-5 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50">
            {adding ? <Spinner size="sm" /> : <DownloadIcon />}
            {t('downloads.download')}
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <h2 className="text-xl font-semibold text-[color:var(--text-primary)]">{t('downloads.queue')}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('downloads.sortBy')}</span>
            {sortOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleSort(option.value)}
                className={[
                  'rounded-xl px-3 py-2 text-xs transition',
                  sortBy === option.value
                    ? 'bg-[color:var(--accent)] text-white'
                    : 'border border-[color:var(--border)] text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]'
                ].join(' ')}
              >
                {t(option.key)}{sortBy === option.value ? (sortDirection === 'asc' ? ` ${t('downloads.asc')}` : ` ${t('downloads.desc')}`) : ''}
              </button>
            ))}
          </div>
        </div>
        {sortedTorrents.length > 0 ? (
          sortedTorrents.map((torrent) => <TorrentRow key={torrent.hash} torrent={torrent} onAction={handleAction} />)
        ) : (
          <EmptyState
            icon={<DownloadIcon />}
            title={t('downloads.noTorrents')}
            description={status.ok ? t('downloads.noTorrentsDescConnected') : (status.error || t('downloads.noTorrentsDescDisconnected'))}
          />
        )}
      </section>
    </div>
  )
}
