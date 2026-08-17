import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useTranslation } from '@/i18n'
import Spinner from '@/components/ui/Spinner'
import EmptyState from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { useFavoritesStore } from '@/store/favoritesStore'
import { useWatchProgressStore, getProgressKey, formatProgress, progressPercent } from '@/store/watchProgressStore'
import { useLibraryStatusStore } from '@/store/libraryStatusStore'
import { getEffectiveStatus } from '@/utils/libraryProgress'

function HeartIcon({ filled }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="m12 20-1.1-1C6 14.5 3 11.8 3 8.5A4.5 4.5 0 0 1 7.5 4 5 5 0 0 1 12 6.1 5 5 0 0 1 16.5 4 4.5 4.5 0 0 1 21 8.5c0 3.3-3 6-7.9 10.5L12 20Z" />
    </svg>
  )
}

function FolderIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5v-9Z" />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
      <path d="M8 6v12l10-6-10-6Z" />
    </svg>
  )
}

function formatSize(bytes) {
  const value = Number(bytes || 0)
  if (value >= 1024 * 1024 * 1024) return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} MB`
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`
  return `${Math.round(value)} B`
}

function getDirectoryName(filePath) {
  return String(filePath || '').replace(/[\\/][^\\/]+$/, '')
}

function Poster({ detail }) {
  const { t } = useTranslation()
  const [imageError, setImageError] = useState(false)

  if (detail?.poster && !imageError) {
    return (
      <img
        src={detail.poster}
        alt={detail.title}
        className="h-full w-full object-cover"
        onError={() => setImageError(true)}
      />
    )
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,var(--accent-muted),transparent)] px-8 text-center text-2xl font-semibold text-[color:var(--text-primary)]">
      {detail?.title || t('mediaDetails.noPoster')}
    </div>
  )
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M5 13l4 4L19 7" />
    </svg>
  )
}

function UndoIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M3 10h13a4 4 0 0 1 0 8H7" />
      <path d="m7 6-4 4 4 4" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 7h16" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M6 7l1 13h10l1-13" />
      <path d="M9 7V4h6v3" />
    </svg>
  )
}

function MetadataEditor({ detail, onSave, onReset }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [advanced, setAdvanced] = useState(false)
  const [saving, setSaving] = useState(false)
  const [searching, setSearching] = useState(false)
  const [options, setOptions] = useState([])
  const [form, setForm] = useState({
    title: detail.title || '',
    year: detail.year || '',
    poster: detail.poster || '',
    synopsis: detail.synopsis || '',
    genres: detail.genres?.join(', ') || '',
    duration: detail.duration || '',
    director: detail.director || '',
    cast: detail.cast?.join(', ') || '',
    rating: detail.rating || ''
  })

  useEffect(() => {
    setForm({
      title: detail.title || '',
      year: detail.year || '',
      poster: detail.poster || '',
      synopsis: detail.synopsis || '',
      genres: detail.genres?.join(', ') || '',
      duration: detail.duration || '',
      director: detail.director || '',
      cast: detail.cast?.join(', ') || '',
      rating: detail.rating || ''
    })
  }, [detail])

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSave() {
    setSaving(true)
    await onSave({
      ...form,
      genres: form.genres,
      cast: form.cast
    })
    setSaving(false)
    setOpen(false)
  }

  async function handleReset() {
    setSaving(true)
    await onReset()
    setSaving(false)
    setOpen(false)
  }

  async function searchOptions() {
    setSearching(true)
    const result = await window.electronAPI?.librarySearchMetadataOptions?.(detail.id)
    setOptions(Array.isArray(result?.options) ? result.options : [])
    setSearching(false)
  }

  async function useOption(option) {
    setSaving(true)
    await onSave(option)
    setSaving(false)
    setOpen(false)
  }

  return (
    <section className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-card)]/35 p-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-sm uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('mediaDetails.metadataManual')}</h2>
          <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
            {detail.manualOverride ? t('mediaDetails.metadataManualUsing') : t('mediaDetails.metadataManualChoose')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const nextOpen = !open
            setOpen(nextOpen)
            if (nextOpen && options.length === 0) setTimeout(searchOptions, 0)
          }}
          className="rounded-xl border border-[color:var(--border)] px-4 py-2 text-sm text-[color:var(--text-primary)] hover:bg-[color:var(--bg-hover)]"
        >
          {open ? t('mediaDetails.closeOptions') : t('mediaDetails.changeData')}
        </button>
      </div>

      {open ? (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={searchOptions} disabled={searching} className="rounded-xl bg-[color:var(--accent)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
              {searching ? t('mediaDetails.searchingDots') : t('mediaDetails.searchOptions')}
            </button>
            <button type="button" onClick={() => setAdvanced((value) => !value)} className="rounded-xl border border-[color:var(--border)] px-4 py-2 text-sm text-[color:var(--text-primary)] hover:bg-[color:var(--bg-hover)]">
              {advanced ? t('mediaDetails.hideManual') : t('mediaDetails.manualEdit')}
            </button>
            <button type="button" onClick={handleReset} disabled={saving} className="rounded-xl border border-[#e05555]/35 px-4 py-2 text-sm text-[#e05555] hover:bg-[#e05555]/10 disabled:opacity-50">
              {t('mediaDetails.restoreAutomatic')}
            </button>
          </div>

          {options.length > 0 ? (
            <div className="grid gap-3 lg:grid-cols-2">
              {options.map((option, index) => (
                <article key={`${option.provider}-${option.title}-${option.year}-${index}`} className="flex gap-3 rounded-2xl border border-[color:var(--border)] bg-black/10 p-3">
                  <div className="h-28 w-20 shrink-0 overflow-hidden rounded-xl bg-[color:var(--bg-secondary)]">
                    {option.poster ? <img src={option.poster} alt={option.title} className="h-full w-full object-cover" /> : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-[color:var(--text-primary)]">{option.title || t('mediaDetails.noTitle')}</h3>
                      {option.year ? <span className="text-xs text-[color:var(--text-muted)]">{option.year}</span> : null}
                    </div>
                    <p className="mt-1 text-xs uppercase tracking-[0.16em] text-[color:var(--accent)]">{option.provider}</p>
                    <p className="mt-2 line-clamp-3 text-xs leading-5 text-[color:var(--text-secondary)]">{option.synopsis || t('mediaDetails.noSynopsis')}</p>
                    <button type="button" onClick={() => useOption(option)} disabled={saving} className="mt-3 rounded-xl bg-[color:var(--accent)] px-3 py-2 text-xs font-medium text-white disabled:opacity-50">
                      {t('mediaDetails.useThisOption')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-[color:var(--border)] bg-black/10 p-4 text-sm text-[color:var(--text-secondary)]">
              {searching ? t('mediaDetails.searchingMatches') : t('mediaDetails.noOptionsLoaded')}
            </p>
          )}

          {advanced ? (
            <div className="space-y-4 border-t border-[color:var(--border)] pt-4">
              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_120px_120px]">
                <input value={form.title} onChange={(event) => updateField('title', event.target.value)} placeholder={t('mediaDetails.titlePlaceholder')} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]" />
                <input value={form.year} onChange={(event) => updateField('year', event.target.value)} placeholder={t('mediaDetails.yearPlaceholder')} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]" />
                <input value={form.rating} onChange={(event) => updateField('rating', event.target.value)} placeholder={t('mediaDetails.ratingPlaceholder')} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]" />
              </div>
              <input value={form.poster} onChange={(event) => updateField('poster', event.target.value)} placeholder={t('mediaDetails.posterUrlPlaceholder')} className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]" />
              <textarea value={form.synopsis} onChange={(event) => updateField('synopsis', event.target.value)} rows={5} placeholder={t('mediaDetails.synopsisPlaceholder')} className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]" />
              <div className="grid gap-3 md:grid-cols-2">
                <input value={form.genres} onChange={(event) => updateField('genres', event.target.value)} placeholder={t('mediaDetails.genresPlaceholder')} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]" />
                <input value={form.duration} onChange={(event) => updateField('duration', event.target.value)} placeholder={t('mediaDetails.durationPlaceholder')} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]" />
                <input value={form.director} onChange={(event) => updateField('director', event.target.value)} placeholder={t('mediaDetails.directorPlaceholder')} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]" />
                <input value={form.cast} onChange={(event) => updateField('cast', event.target.value)} placeholder={t('mediaDetails.castPlaceholder')} className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-4 py-3 text-sm outline-none focus:border-[color:var(--accent)]" />
              </div>
              <button type="button" onClick={handleSave} disabled={saving} className="rounded-xl bg-[color:var(--accent)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
                {saving ? t('mediaDetails.savingDots') : t('mediaDetails.saveManual')}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

function EpisodeModal({ detail, season, episode, progressKey, progress, nextEpisode, onClose, onPlay, onDeleted }) {
  const { t } = useTranslation()
  const { show } = useToast()
  const markWatched = useWatchProgressStore((state) => state.markWatched)
  const markUnwatched = useWatchProgressStore((state) => state.markUnwatched)
  const pct = progressPercent(progress)
  const filePath = episode?.filePath || ''
  const title = `${detail.title} - T${season.number}E${String(episode.number).padStart(2, '0')} ${episode.title}`
  const playbackMeta = {
    type: detail.type,
    imdbId: detail.imdbId || '',
    season: season.number,
    episode: episode.number
  }
  const [metadata, setMetadata] = useState(null)
  const [metadataLoading, setMetadataLoading] = useState(true)
  const [subtitles, setSubtitles] = useState([])
  const [loadingSubtitles, setLoadingSubtitles] = useState(false)
  const [subtitleId, setSubtitleId] = useState('auto')

  useEffect(() => {
    let cancelled = false
    async function loadMetadata() {
      setMetadataLoading(true)
      try {
        const result = await window.electronAPI?.episodeMetadata?.({
          seriesTitle: detail.title,
          imdbId: detail.imdbId || '',
          season: season.number,
          episode: episode.number
        })
        if (!cancelled) setMetadata(result?.metadata || null)
      } catch {
        if (!cancelled) setMetadata(null)
      } finally {
        if (!cancelled) setMetadataLoading(false)
      }
    }

    loadMetadata()
    return () => {
      cancelled = true
    }
  }, [detail.title, detail.imdbId, season.number, episode.number])

  useEffect(() => {
    let cancelled = false
    async function loadSubtitles() {
      setLoadingSubtitles(true)
      try {
        const result = await window.electronAPI?.subtitlesList?.({
          filePath,
          title,
          progressKey,
          ...playbackMeta
        })
        if (!cancelled) setSubtitles(Array.isArray(result) ? result : [])
      } catch {
        if (!cancelled) setSubtitles([])
      } finally {
        if (!cancelled) setLoadingSubtitles(false)
      }
    }

    loadSubtitles()
    return () => {
      cancelled = true
    }
  }, [filePath, title, progressKey, detail.imdbId, season.number, episode.number])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  async function handlePlay() {
    await onPlay({
      filePath,
      progressKey,
      title,
      startTime: progress?.currentTime || 0,
      nextEpisode,
      playbackMeta: {
        ...playbackMeta,
        subtitleId
      }
    })
  }

  async function handleMarkWatched() {
    await markWatched(progressKey)
    show(t('mediaDetails.markedWatched'), 'success')
  }

  async function handleMarkUnwatched() {
    await markUnwatched(progressKey)
    show(t('mediaDetails.markedUnwatched'), 'info')
  }

  async function handleTrashFile() {
    if (!window.confirm(t('mediaDetails.trashFileConfirm'))) return
    const result = await window.electronAPI?.trashPath?.(filePath)
    if (!result?.ok) {
      show(result?.error || t('mediaDetails.trashFileFailed'), 'error')
      return
    }
    show(t('mediaDetails.fileTrashed'), 'success')
    await window.electronAPI?.libraryRescan?.()
    await onDeleted?.()
  }

  async function handleTrashFolder() {
    const folder = getDirectoryName(filePath)
    if (!folder || !window.confirm(t('mediaDetails.trashFolderConfirm', { folder }))) return
    const result = await window.electronAPI?.trashPath?.(folder)
    if (!result?.ok) {
      show(result?.error || t('mediaDetails.trashFolderFailed'), 'error')
      return
    }
    show(t('mediaDetails.folderTrashed'), 'success')
    await window.electronAPI?.libraryRescan?.()
    await onDeleted?.()
  }

  const modal = (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div
        className="max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-[28px] border border-white/10 bg-[color:var(--bg-secondary)] shadow-[0_30px_120px_rgba(0,0,0,0.65)]"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[color:var(--border)] p-5">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.26em] text-[color:var(--accent)]">{t('mediaDetails.seasonEpisode', { season: season.number, episode: episode.number })}</p>
            <h2 className="mt-2 text-2xl font-semibold text-[color:var(--text-primary)]">
              {metadata?.title || episode.title || t('mediaDetails.episodeNumber', { number: episode.number })}
            </h2>
            <p className="mt-1 truncate text-xs text-[color:var(--text-muted)]">{filePath}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[color:var(--border)] px-4 py-2 text-sm text-[color:var(--text-primary)] transition hover:bg-[color:var(--bg-hover)]"
          >
            {t('mediaDetails.close')}
          </button>
        </div>

        <div className="grid max-h-[calc(92vh-86px)] gap-5 overflow-y-auto p-5 lg:grid-cols-[280px_minmax(0,1fr)]">
          <div className="space-y-4">
            <div className="overflow-hidden rounded-[22px] border border-[color:var(--border)] bg-black/20">
              {metadata?.image ? (
                <img src={metadata.image} alt={metadata.title || episode.title} className="aspect-video w-full object-cover" />
              ) : (
                <div className="flex aspect-video items-center justify-center bg-[linear-gradient(135deg,var(--accent-muted),transparent)] p-6 text-center text-sm text-[color:var(--text-secondary)]">
                  {metadataLoading ? t('mediaDetails.searchingImage') : t('mediaDetails.noEpisodeImage')}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[color:var(--border)] bg-black/10 p-3">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('mediaDetails.rating')}</p>
                <p className="mt-2 text-lg font-semibold text-[color:var(--text-primary)]">{metadata?.rating || t('mediaDetails.notAvailable')}</p>
              </div>
              <div className="rounded-2xl border border-[color:var(--border)] bg-black/10 p-3">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('mediaDetails.progress')}</p>
                <p className="mt-2 text-lg font-semibold text-[color:var(--text-primary)]">{progress?.watched ? t('mediaDetails.watched') : `${pct}%`}</p>
              </div>
              <div className="rounded-2xl border border-[color:var(--border)] bg-black/10 p-3">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('mediaDetails.quality')}</p>
                <p className="mt-2 text-sm font-medium text-[color:var(--text-primary)]">{episode.quality || detail.quality || t('mediaDetails.notAvailable')}</p>
              </div>
              <div className="rounded-2xl border border-[color:var(--border)] bg-black/10 p-3">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('mediaDetails.size')}</p>
                <p className="mt-2 text-sm font-medium text-[color:var(--text-primary)]">{formatSize(episode.size)}</p>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            <section>
              <h3 className="text-sm uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('mediaDetails.episodeSynopsis')}</h3>
              <p className="mt-3 text-sm leading-7 text-[color:var(--text-secondary)]">
                {metadataLoading ? t('mediaDetails.searchingSynopsis') : metadata?.synopsis || t('mediaDetails.noEpisodeSynopsis')}
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-[color:var(--text-muted)]">
                {metadata?.airDate ? <span>{t('mediaDetails.airDate', { date: metadata.airDate })}</span> : null}
                {metadata?.runtime ? <span>{t('mediaDetails.runtime', { runtime: metadata.runtime })}</span> : null}
                {metadata?.provider ? <span>{t('mediaDetails.metadataSource', { source: metadata.provider })}</span> : null}
              </div>
            </section>

            {pct > 0 && pct < 100 ? (
              <div className="h-2 overflow-hidden rounded-full bg-black/25">
                <div className="h-full rounded-full bg-[color:var(--accent)]" style={{ width: `${pct}%` }} />
              </div>
            ) : null}

            <section className="rounded-2xl border border-[color:var(--border)] bg-black/10 p-4">
              <h3 className="text-sm uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('mediaDetails.playbackSettings')}</h3>
              <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
                <select
                  value={subtitleId}
                  onChange={(event) => setSubtitleId(event.target.value)}
                  className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-3 py-3 text-sm text-[color:var(--text-primary)] outline-none focus:border-[color:var(--accent)]"
                >
                  <option value="auto">{loadingSubtitles ? t('mediaDetails.searchingSubtitles') : t('mediaDetails.autoSubtitles')}</option>
                  <option value="none">{t('mediaDetails.noSubtitles')}</option>
                  {subtitles.map((subtitle) => (
                    <option key={subtitle.id} value={subtitle.id}>
                      {subtitle.lang ? `${subtitle.lang.toUpperCase()} - ` : ''}{subtitle.label || subtitle.fileName || subtitle.source}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    setLoadingSubtitles(true)
                    try {
                      const result = await window.electronAPI?.subtitlesList?.({ filePath, title, progressKey, ...playbackMeta })
                      setSubtitles(Array.isArray(result) ? result : [])
                    } finally {
                      setLoadingSubtitles(false)
                    }
                  }}
                  className="rounded-xl border border-[color:var(--border)] px-4 py-3 text-sm text-[color:var(--text-primary)] transition hover:bg-[color:var(--bg-hover)]"
                >
                  {t('mediaDetails.searchSubtitles')}
                </button>
              </div>
            </section>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handlePlay}
                className="inline-flex items-center gap-2 rounded-xl bg-[color:var(--accent)] px-5 py-3 text-sm font-medium text-white transition hover:brightness-110"
              >
                <PlayIcon />
                {progress && !progress.watched && progress.currentTime > 0 ? t('mediaDetails.continueFrom', { position: formatProgress(progress) }) : t('mediaDetails.play')}
              </button>
              <button type="button" onClick={() => window.electronAPI?.openFolder?.(getDirectoryName(filePath))} className="inline-flex items-center gap-2 rounded-xl border border-[color:var(--border)] px-4 py-3 text-sm text-[color:var(--text-primary)] transition hover:bg-[color:var(--bg-hover)]">
                <FolderIcon />
                {t('mediaDetails.openFolder')}
              </button>
              {progress?.watched ? (
                <button type="button" onClick={handleMarkUnwatched} className="inline-flex items-center gap-2 rounded-xl border border-[color:var(--border)] px-4 py-3 text-sm text-[color:var(--text-secondary)] transition hover:bg-[color:var(--bg-hover)]">
                  <UndoIcon />
                  {t('mediaDetails.notWatched')}
                </button>
              ) : (
                <button type="button" onClick={handleMarkWatched} className="inline-flex items-center gap-2 rounded-xl border border-[#1f8b58]/40 px-4 py-3 text-sm text-[#84d49c] transition hover:bg-[#1f8b58]/15">
                  <CheckIcon />
                  {t('mediaDetails.markWatched')}
                </button>
              )}
              <button type="button" onClick={handleTrashFile} className="inline-flex items-center gap-2 rounded-xl border border-[#e05555]/35 px-4 py-3 text-sm text-[#e05555] transition hover:bg-[#e05555]/10">
                <TrashIcon />
                {t('mediaDetails.deleteFile')}
              </button>
              <button type="button" onClick={handleTrashFolder} className="inline-flex items-center gap-2 rounded-xl border border-[#e05555]/35 px-4 py-3 text-sm text-[#e05555] transition hover:bg-[#e05555]/10">
                <TrashIcon />
                {t('mediaDetails.deleteFolder')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  if (typeof document === 'undefined') return modal
  return createPortal(modal, document.body)
}

function FileActions({ filePath, onPlay, progressKey, title, playbackMeta }) {
  const { t } = useTranslation()
  const progress = useWatchProgressStore((state) => state.progress[progressKey])
  const markWatched = useWatchProgressStore((state) => state.markWatched)
  const markUnwatched = useWatchProgressStore((state) => state.markUnwatched)
  const { show } = useToast()
  const pct = progressPercent(progress)
  const [subtitles, setSubtitles] = useState([])
  const [subtitlesLoaded, setSubtitlesLoaded] = useState(false)
  const [loadingSubtitles, setLoadingSubtitles] = useState(false)
  const [subtitleId, setSubtitleId] = useState('auto')

  async function loadSubtitles(force = false) {
    if ((subtitlesLoaded && !force) || loadingSubtitles) return
    setLoadingSubtitles(true)
    try {
      const result = await window.electronAPI?.subtitlesList?.({
        filePath,
        title,
        progressKey,
        ...playbackMeta
      })
      setSubtitles(Array.isArray(result) ? result : [])
      setSubtitlesLoaded(true)
    } catch {
      show(t('mediaDetails.couldNotLoad'), 'error')
    } finally {
      setLoadingSubtitles(false)
    }
  }

  async function handlePlay() {
    await onPlay({
      filePath,
      progressKey,
      title,
      startTime: progress?.currentTime || 0,
      playbackMeta: {
        ...playbackMeta,
        subtitleId
      }
    })
  }

  async function handleMarkWatched() {
    await markWatched(progressKey)
    show(t('mediaDetails.markedWatched'), 'success')
  }

  async function handleMarkUnwatched() {
    await markUnwatched(progressKey)
    show(t('mediaDetails.markedUnwatched'), 'info')
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handlePlay}
        className="inline-flex items-center gap-2 rounded-xl bg-[color:var(--accent)] px-3 py-2 text-xs font-medium text-white transition hover:brightness-110"
      >
        <PlayIcon />
        {progress && !progress.watched && progress.currentTime > 0 ? t('cw.continue') : t('mediaDetails.play')}
      </button>
      <select
        value={subtitleId}
        onFocus={() => loadSubtitles(false)}
        onMouseDown={() => loadSubtitles(false)}
        onChange={(event) => setSubtitleId(event.target.value)}
        className="max-w-[190px] rounded-xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-3 py-2 text-xs text-[color:var(--text-primary)] outline-none transition focus:border-[color:var(--accent)]"
        title={t('mediaDetails.subtitleSelection')}
      >
        <option value="auto">{loadingSubtitles ? t('mediaDetails.searchingSubtitles') : t('mediaDetails.autoSubtitles')}</option>
        <option value="none">{t('mediaDetails.noSubtitles')}</option>
        {subtitles.map((subtitle) => (
          <option key={subtitle.id} value={subtitle.id}>
            {subtitle.lang ? `${subtitle.lang.toUpperCase()} - ` : ''}{subtitle.label || subtitle.fileName || subtitle.source}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => loadSubtitles(true)}
        disabled={loadingSubtitles}
        className="rounded-xl border border-[color:var(--border)] px-3 py-2 text-xs text-[color:var(--text-secondary)] transition hover:bg-[color:var(--bg-hover)] disabled:opacity-50"
      >
        {t('mediaDetails.subs')}
      </button>
      <button
        type="button"
        onClick={() => window.electronAPI?.openFolder?.(filePath.replace(/\\[^\\]+$/, ''))}
        className="inline-flex items-center gap-2 rounded-xl border border-[color:var(--border)] px-3 py-2 text-xs text-[color:var(--text-primary)] transition hover:bg-[color:var(--bg-hover)]"
      >
        <FolderIcon />
        {t('mediaDetails.folder')}
      </button>
      {progress?.watched ? (
        <button
          type="button"
          onClick={handleMarkUnwatched}
          className="inline-flex items-center gap-1 rounded-xl border border-[color:var(--border)] px-3 py-2 text-xs text-[color:var(--text-secondary)] transition hover:bg-[color:var(--bg-hover)]"
        >
          <UndoIcon />
          {t('mediaDetails.notWatched')}
        </button>
      ) : (
        <button
          type="button"
          onClick={handleMarkWatched}
          className="inline-flex items-center gap-1 rounded-xl border border-[#1f8b58]/40 px-3 py-2 text-xs text-[#84d49c] transition hover:bg-[#1f8b58]/15"
        >
          <CheckIcon />
          {t('mediaDetails.watchedShort')}
        </button>
      )}
    </div>
  )
}

export default function MediaDetails() {
  const { t } = useTranslation()
  const { mediaId } = useParams()
  const location = useLocation()
  const { show } = useToast()
  const favorites = useFavoritesStore((state) => state.favorites)
  const addFavorite = useFavoritesStore((state) => state.addFavorite)
  const removeFavorite = useFavoritesStore((state) => state.removeFavorite)
  const [detail, setDetail] = useState(location.state?.item || null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [expandedSeason, setExpandedSeason] = useState(null)
  const [selectedEpisode, setSelectedEpisode] = useState(null)

  const progress = useWatchProgressStore((state) => state.progress)
  const statuses = useLibraryStatusStore((state) => state.statuses)
  const setStatus = useLibraryStatusStore((state) => state.setStatus)
  const isFavorite = useMemo(
    () => favorites.some((entry) => entry.id === mediaId),
    [favorites, mediaId]
  )
  const effectiveStatus = detail ? getEffectiveStatus(detail, progress, statuses) : 'pending'
  const manualStatus = statuses[mediaId] || 'auto'

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await window.electronAPI?.libraryGetItem?.(mediaId)
        if (cancelled) return
        if (!data) {
          setError(t('mediaDetails.notFound'))
          return
        }

        setDetail(data)
        if (Array.isArray(data.seasons) && data.seasons.length > 0) {
          setExpandedSeason(data.seasons[0].number)
        }
      } catch {
        if (!cancelled) setError(t('mediaDetails.couldNotLoad'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [mediaId])

  async function reloadDetailAfterFileChange() {
    const data = await window.electronAPI?.libraryGetItem?.(mediaId)
    if (!data) {
      setSelectedEpisode(null)
      setError(t('mediaDetails.notFound'))
      return
    }
    setDetail(data)
    setSelectedEpisode(null)
  }

  async function handlePlay({ filePath, progressKey, title, startTime = 0, nextEpisode = null, playbackMeta = {} }) {
    const result = await window.electronAPI?.playerOpenTracked?.({
      filePath,
      progressKey,
      title,
      startTime,
      nextEpisode,
      backTo: `/media/${encodeURIComponent(mediaId)}`,
      ...playbackMeta
    })

    if (result?.ok) {
      const baseKey = startTime > 0 ? 'mediaDetails.resumingVlc' : 'mediaDetails.playingVlc'
      const subPart = result.subtitle?.lang ? t('mediaDetails.withSubs', { lang: result.subtitle.lang.toUpperCase() }) : ''
      show(t(baseKey) + subPart, 'success')
      return
    }

    show(result?.error || t('mediaDetails.cantOpenVlc'), 'error')
  }

  function getNextEpisode(seasonNumber, episodeNumber) {
    if (!detail?.seasons?.length) return null

    const episodes = detail.seasons
      .flatMap((season) => season.episodes.map((episode) => ({ season, episode })))
      .sort((a, b) => {
        if (a.season.number !== b.season.number) return a.season.number - b.season.number
        return a.episode.number - b.episode.number
      })

    const currentIndex = episodes.findIndex(({ season, episode }) => (
      season.number === seasonNumber && episode.number === episodeNumber
    ))
    const next = currentIndex >= 0 ? episodes[currentIndex + 1] : null
    if (!next) return null

    return {
      filePath: next.episode.filePath,
      progressKey: getProgressKey(detail, next.season.number, next.episode.number),
      title: `${detail.title} - T${next.season.number}E${String(next.episode.number).padStart(2, '0')} ${next.episode.title}`,
      backTo: `/media/${encodeURIComponent(mediaId)}`,
      type: detail.type,
      imdbId: detail.imdbId || '',
      season: next.season.number,
      episode: next.episode.number
    }
  }

  function toggleFavorite() {
    if (!detail) return

    if (isFavorite) {
      removeFavorite(detail.id)
      show(t('mediaDetails.removedFromFavorites'), 'info')
      return
    }

    addFavorite(detail)
    show(t('mediaDetails.addedToFavorites'), 'success')
  }

  async function saveMetadataOverride(data) {
    const result = await window.electronAPI?.libraryUpdateMetadataOverride?.(mediaId, data)
    if (!result?.ok) {
      show(result?.error || t('mediaDetails.couldNotSaveData'), 'error')
      return
    }
    setDetail(result.item)
    show(t('mediaDetails.dataSaved'), 'success')
  }

  async function resetMetadataOverride() {
    const result = await window.electronAPI?.libraryClearMetadataOverride?.(mediaId)
    if (!result?.ok) {
      show(result?.error || t('mediaDetails.couldNotRestoreMetadata'), 'error')
      return
    }
    setDetail(result.item)
    show(t('mediaDetails.metadataRestored'), 'info')
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-[color:var(--text-secondary)]">
          <Spinner size="md" />
          {t('mediaDetails.loadingDetail')}
        </div>
      </div>
    )
  }

  if (error || !detail) {
    return (
      <EmptyState
        icon={<HeartIcon filled={false} />}
        title={t('mediaDetails.couldNotOpenDetail')}
        description={error || t('mediaDetails.noInfo')}
        action={(
          <Link
            to="/home"
            className="rounded-xl bg-[color:var(--accent)] px-4 py-2 text-sm font-medium text-white"
          >
            {t('mediaDetails.backToLibrary')}
          </Link>
        )}
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link to="/home" className="text-sm text-[color:var(--accent)] hover:underline">
          {t('mediaDetails.backToLibrary')}
        </Link>
        <button
          type="button"
          onClick={toggleFavorite}
          className={[
            'flex h-11 w-11 items-center justify-center rounded-full border transition',
            isFavorite
              ? 'border-[#e05555] bg-[#e05555]/15 text-[#e05555]'
              : 'border-[color:var(--border)] text-[color:var(--text-secondary)] hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]'
          ].join(' ')}
        >
          <HeartIcon filled={isFavorite} />
        </button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[280px_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-[20px] border border-[color:var(--border)] bg-[color:var(--bg-card)]">
          <div className="aspect-[2/3]">
            <Poster detail={detail} />
          </div>
        </div>

        <div className="space-y-5">
          <header className="space-y-3">
            <h1 className="text-4xl font-semibold text-[color:var(--text-primary)]">{detail.title}</h1>
            <div className="flex flex-wrap gap-3 text-sm text-[color:var(--text-secondary)]">
              {detail.year ? <span>{detail.year}</span> : null}
              {detail.quality ? <span>{detail.quality}</span> : null}
              {detail.language ? <span>{detail.language}</span> : null}
              {detail.duration ? <span>{detail.duration}</span> : null}
              {detail.rating ? <span>IMDb {detail.rating}</span> : null}
              <span className="uppercase text-[color:var(--accent)]">{t('mediaDetails.local')}</span>
            </div>
            {detail.genres?.length ? (
              <div className="flex flex-wrap gap-2">
                {detail.genres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-full border border-[color:var(--border)] px-3 py-1 text-xs text-[color:var(--text-secondary)]"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            ) : null}
          </header>

          {detail.synopsis ? (
            <section>
              <h2 className="mb-2 text-sm uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('mediaDetails.synopsis')}</h2>
              <p className="text-sm leading-7 text-[color:var(--text-secondary)]">{detail.synopsis}</p>
            </section>
          ) : null}

          <section className="grid gap-4 md:grid-cols-3">
            <div>
              <h2 className="mb-2 text-sm uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('mediaDetails.director')}</h2>
              <p className="text-sm text-[color:var(--text-primary)]">{detail.director || t('mediaDetails.notAvailableShort')}</p>
            </div>
            <div>
              <h2 className="mb-2 text-sm uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('mediaDetails.cast')}</h2>
              <p className="text-sm text-[color:var(--text-primary)]">
                {detail.cast?.length ? detail.cast.join(', ') : t('mediaDetails.notAvailableShort')}
              </p>
            </div>
            <div>
              <h2 className="mb-2 text-sm uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('mediaDetails.size')}</h2>
              <p className="text-sm text-[color:var(--text-primary)]">{formatSize(detail.totalSize)}</p>
            </div>
          </section>

          <section className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-card)]/35 p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-sm uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('mediaDetails.status')}</h2>
                <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
                  {t('mediaDetails.current')}: <span className="text-[color:var(--accent)]">{t(`status.${effectiveStatus}`)}</span>
                </p>
              </div>
              <select
                value={manualStatus}
                onChange={(event) => {
                  setStatus(mediaId, event.target.value)
                  show(t('mediaDetails.statusUpdated'), 'success')
                }}
                className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg-secondary)] px-3 py-2 text-sm text-[color:var(--text-primary)] outline-none focus:border-[color:var(--accent)]"
              >
                <option value="auto">{t('status.auto')}</option>
                <option value="pending">{t('status.pending')}</option>
                <option value="watching">{t('status.watching')}</option>
                <option value="completed">{t('status.completed')}</option>
                <option value="paused">{t('status.paused')}</option>
              </select>
            </div>
          </section>

          <MetadataEditor detail={detail} onSave={saveMetadataOverride} onReset={resetMetadataOverride} />

          {detail.type === 'series' ? (
            <section className="space-y-3">
              <h2 className="text-sm uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('mediaDetails.seasons')}</h2>
              {detail.seasons?.map((season) => {
                const expanded = expandedSeason === season.number
                const watchedCount = season.episodes.filter((ep) => {
                  const epKey = getProgressKey(detail, season.number, ep.number)
                  return progress[epKey]?.watched
                }).length
                const totalCount = season.episodes.length
                const allWatched = watchedCount === totalCount && totalCount > 0
                return (
                  <div
                    key={season.number}
                    className={[
                      'overflow-hidden rounded-2xl border',
                      allWatched ? 'border-[#1f8b58]/30' : 'border-[color:var(--border)]',
                      'bg-[color:var(--bg-card)]/35'
                    ].join(' ')}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedSeason(expanded ? null : season.number)}
                      className="flex w-full items-center justify-between px-4 py-3 text-left"
                    >
                      <div className="flex items-center gap-3">
                        <span className={['font-medium', allWatched ? 'text-[#84d49c]' : 'text-[color:var(--text-primary)]'].join(' ')}>
                          {t('mediaDetails.seasonNumber', { number: season.number })}
                        </span>
                        {allWatched ? (
                          <span className="rounded-full bg-[#1f8b58]/20 px-2 py-0.5 text-[10px] text-[#84d49c]">{t('mediaDetails.completed')}</span>
                        ) : watchedCount > 0 ? (
                          <span className="rounded-full bg-[color:var(--accent-muted)] px-2 py-0.5 text-[10px] text-[color:var(--accent)]">{watchedCount}/{totalCount}</span>
                        ) : null}
                      </div>
                      <span className="text-sm text-[color:var(--text-secondary)]">{t('mediaDetails.episodesCount', { count: totalCount })}</span>
                    </button>

                    {expanded ? (
                      <div className="space-y-3 border-t border-[color:var(--border)] px-4 py-4">
                        {season.episodes.map((episode) => {
                          const epKey = getProgressKey(detail, season.number, episode.number)
                          const epProgress = progress[epKey]
                          const epPct = progressPercent(epProgress)
                          return (
                            <button
                              type="button"
                              key={`${season.number}-${episode.number}-${episode.filePath}`}
                              onClick={() => setSelectedEpisode({ season, episode, progressKey: epKey })}
                              className="flex w-full flex-col gap-3 rounded-2xl border border-[color:var(--border)] bg-black/10 p-4 text-left transition hover:border-[color:var(--accent)] hover:bg-[color:var(--bg-hover)] lg:flex-row lg:items-center lg:justify-between"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-3">
                                  <p className={[
                                    'text-sm font-medium',
                                    epProgress?.watched ? 'text-[color:var(--text-muted)]' : 'text-[color:var(--text-primary)]'
                                  ].join(' ')}>
                                    E{String(episode.number).padStart(2, '0')} {episode.title}
                                  </p>
                                  {epProgress?.watched ? (
                                    <span className="rounded-full bg-[#1f8b58]/20 px-2 py-0.5 text-[10px] text-[#84d49c]">{t('mediaDetails.watchedShort')}</span>
                                  ) : null}
                                  {epProgress && !epProgress.watched && epPct > 0 ? (
                                    <span className="rounded-full bg-[color:var(--accent-muted)] px-2 py-0.5 text-[10px] text-[color:var(--accent)]">{epPct}%</span>
                                  ) : null}
                                </div>
                                <p className="mt-1 truncate text-xs text-[color:var(--text-muted)]">{episode.filePath}</p>
                                {epPct > 0 && epPct < 100 ? (
                                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-black/20">
                                    <div
                                      className="h-full rounded-full bg-[color:var(--accent)]"
                                      style={{ width: `${epPct}%` }}
                                    />
                                  </div>
                                ) : null}
                              </div>
                              <div className="flex flex-wrap items-center gap-3">
                                {episode.quality ? <span className="text-xs text-[color:var(--text-secondary)]">{episode.quality}</span> : null}
                                {episode.language ? <span className="text-xs text-[color:var(--text-secondary)]">{episode.language}</span> : null}
                                <span className="text-xs text-[color:var(--text-secondary)]">{formatSize(episode.size)}</span>
                                <span className="rounded-xl bg-[color:var(--accent-muted)] px-3 py-2 text-xs font-medium text-[color:var(--accent)]">{t('mediaDetails.detailsBtn')}</span>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </section>
          ) : (
            <section className="space-y-3">
              <h2 className="text-sm uppercase tracking-[0.18em] text-[color:var(--text-muted)]">{t('mediaDetails.files')}</h2>
              {detail.files?.map((file) => {
                const fileKey = getProgressKey(detail)
                const fileProgress = progress[fileKey]
                const filePct = progressPercent(fileProgress)
                return (
                  <div
                    key={file.path}
                    className="flex flex-col gap-3 rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg-card)]/35 p-4 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-3">
                        <p className={[
                          'truncate text-sm font-medium',
                          fileProgress?.watched ? 'text-[color:var(--text-muted)]' : 'text-[color:var(--text-primary)]'
                        ].join(' ')}>
                          {file.path.split('\\').pop()}
                        </p>
                        {fileProgress?.watched ? (
                          <span className="shrink-0 rounded-full bg-[#1f8b58]/20 px-2 py-0.5 text-[10px] text-[#84d49c]">{t('mediaDetails.watchedShort')}</span>
                        ) : null}
                        {fileProgress && !fileProgress.watched && filePct > 0 ? (
                          <span className="shrink-0 rounded-full bg-[color:var(--accent-muted)] px-2 py-0.5 text-[10px] text-[color:var(--accent)]">{filePct}%</span>
                        ) : null}
                      </div>
                      <p className="mt-1 truncate text-xs text-[color:var(--text-muted)]">{file.path}</p>
                      {filePct > 0 && filePct < 100 ? (
                        <div className="mt-2 h-1 overflow-hidden rounded-full bg-black/20">
                          <div
                            className="h-full rounded-full bg-[color:var(--accent)]"
                            style={{ width: `${filePct}%` }}
                          />
                        </div>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      {file.quality ? <span className="text-xs text-[color:var(--text-secondary)]">{file.quality}</span> : null}
                      {file.language ? <span className="text-xs text-[color:var(--text-secondary)]">{file.language}</span> : null}
                      <span className="text-xs text-[color:var(--text-secondary)]">{formatSize(file.size)}</span>
                      <FileActions
                        filePath={file.path}
                        onPlay={handlePlay}
                        progressKey={fileKey}
                        title={detail.title}
                        playbackMeta={{
                          type: detail.type,
                          imdbId: detail.imdbId || ''
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </section>
          )}
        </div>
      </div>
      {selectedEpisode ? (
        <EpisodeModal
          detail={detail}
          season={selectedEpisode.season}
          episode={selectedEpisode.episode}
          progressKey={selectedEpisode.progressKey}
          progress={progress[selectedEpisode.progressKey]}
          nextEpisode={getNextEpisode(selectedEpisode.season.number, selectedEpisode.episode.number)}
          onClose={() => setSelectedEpisode(null)}
          onPlay={handlePlay}
          onDeleted={reloadDetailAfterFileChange}
        />
      ) : null}
    </div>
  )
}
