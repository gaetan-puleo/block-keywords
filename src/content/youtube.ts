import {
  getBlockAction,
  getEnabled,
  getKeywords,
  onBlockActionChanged,
  onEnabledChanged,
  onKeywordsChanged,
} from '@/shared/keywordStore'
import { buildWholeWordRegex, matchesKeyword } from '@/shared/keywordMatcher'
import { applyBlockAction, getBlockedAttr, restoreAllBlocked } from '@/shared/blockAction'
import { getUiStrings } from '@/shared/i18n'

const BLOCKED_ATTR = getBlockedAttr()
const WATCH_OVERLAY_ID = 'news-blocker-video-overlay'

const hideElement = (element: HTMLElement): void => {
  applyBlockAction(element, blockAction)
}

const showAllHidden = (): void => {
  restoreAllBlocked()
}

const getVideoText = (element: HTMLElement): string => {
  const title =
    element.querySelector<HTMLElement>(
      '#video-title, a#video-title, .yt-lockup-metadata-view-model__title, .yt-lockup-metadata-view-model__heading-reset',
    )?.textContent ?? ''
  const channel =
    element.querySelector<HTMLElement>(
      '#channel-name a, ytd-channel-name a, ytd-channel-name, .yt-content-metadata-view-model__metadata-text',
    )?.textContent ?? ''
  return `${title} ${channel} ${element.innerText}`.toLowerCase()
}

const getWatchText = (): string => {
  const title =
    document.querySelector<HTMLElement>('ytd-watch-metadata h1 yt-formatted-string, ytd-watch-metadata h1')
      ?.textContent ?? ''
  const description =
    document.querySelector<HTMLElement>('#description, ytd-watch-metadata #description-inline-expander')
      ?.textContent ?? ''
  return `${title} ${description}`.toLowerCase()
}

const getCurrentVideoId = (): string | null => {
  const params = new URLSearchParams(window.location.search)
  return params.get('v')
}

const getPlayerContainer = (): HTMLElement | null =>
  document.querySelector<HTMLElement>('#movie_player') ?? document.querySelector<HTMLElement>('ytd-player')

const getPlayerVideo = (): HTMLVideoElement | null =>
  document.querySelector<HTMLVideoElement>('video.html5-main-video')

const ensureOverlay = (): HTMLElement | null => {
  const existing = document.getElementById(WATCH_OVERLAY_ID)
  if (existing) {
    return existing
  }

  const player = getPlayerContainer()
  if (!player) {
    return null
  }

  const overlay = document.createElement('div')
  overlay.id = WATCH_OVERLAY_ID
  overlay.style.position = 'absolute'
  overlay.style.inset = '0'
  overlay.style.zIndex = '9999'
  overlay.style.display = 'flex'
  overlay.style.alignItems = 'center'
  overlay.style.justifyContent = 'center'
  overlay.style.background = 'rgba(8, 8, 8, 0.68)'
  overlay.style.pointerEvents = 'auto'

  const card = document.createElement('div')
  card.style.maxWidth = '420px'
  card.style.margin = '16px'
  card.style.padding = '18px 20px'
  card.style.borderRadius = '12px'
  card.style.border = '1px solid rgba(255, 255, 255, 0.16)'
  card.style.background = 'rgba(12, 12, 12, 0.92)'
  card.style.color = '#f5f4ef'
  card.style.fontSize = '14px'
  card.style.textAlign = 'center'
  card.style.boxShadow = '0 18px 48px rgba(0, 0, 0, 0.35)'

  const ui = getUiStrings().youtubeOverlay

  const title = document.createElement('div')
  title.textContent = ui.title
  title.style.fontSize = '16px'
  title.style.fontWeight = '600'
  title.style.marginBottom = '8px'

  const body = document.createElement('div')
  body.textContent = ui.body
  body.style.marginBottom = '14px'

  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = ui.button
  button.style.border = 'none'
  button.style.borderRadius = '999px'
  button.style.padding = '10px 18px'
  button.style.fontSize = '13px'
  button.style.fontWeight = '600'
  button.style.cursor = 'pointer'
  button.style.background = '#e01b24'
  button.style.color = '#fff'

  card.append(title, body, button)
  overlay.append(card)

  const computed = window.getComputedStyle(player)
  if (computed.position === 'static') {
    player.style.position = 'relative'
  }

  player.append(overlay)
  return overlay
}

const removeOverlay = (): void => {
  const overlay = document.getElementById(WATCH_OVERLAY_ID)
  overlay?.remove()
}

let keywordRegex: RegExp | null = null
let isEnabled = true
let blockAction: 'hide' | 'blur' | 'emoji' = 'hide'
let scanScheduled = false
let watchBlocked = false
let allowPlayback = true
let overrideVideoId: string | null = null
let playGuard: ((event: Event) => void) | null = null
let lastUrl = window.location.href

const scanVideos = (): void => {
  if (!keywordRegex || !isEnabled) {
    return
  }
  const selectors = [
    'ytd-rich-item-renderer',
    'ytd-video-renderer',
    'ytd-compact-video-renderer',
    'ytd-grid-video-renderer',
    'ytd-playlist-renderer',
    'yt-lockup-view-model',
  ]
  const items = document.querySelectorAll<HTMLElement>(selectors.join(','))
  for (const item of items) {
    if (item.getAttribute(BLOCKED_ATTR) === 'true') {
      continue
    }
    const text = getVideoText(item)
    if (matchesKeyword(keywordRegex, text)) {
      hideElement(item)
    }
  }
}

const attachPlayGuard = (video: HTMLVideoElement): void => {
  if (playGuard) {
    return
  }
  playGuard = () => {
    if (!allowPlayback) {
      video.pause()
    }
  }
  video.addEventListener('play', playGuard, true)
}

const detachPlayGuard = (video: HTMLVideoElement | null): void => {
  if (!playGuard || !video) {
    playGuard = null
    return
  }
  video.removeEventListener('play', playGuard, true)
  playGuard = null
}

const clearWatchBlock = (): void => {
  if (!watchBlocked) {
    return
  }
  watchBlocked = false
  allowPlayback = true
  removeOverlay()
  detachPlayGuard(getPlayerVideo())
}

const applyWatchBlock = (): void => {
  const video = getPlayerVideo()
  if (!video) {
    return
  }
  watchBlocked = true
  allowPlayback = false
  const overlay = ensureOverlay()
  const button = overlay?.querySelector<HTMLButtonElement>('button') ?? null
  if (button) {
    button.onclick = () => {
      overrideVideoId = getCurrentVideoId()
      allowPlayback = true
      watchBlocked = false
      removeOverlay()
      detachPlayGuard(video)
      void video.play().catch(() => undefined)
    }
  }
  attachPlayGuard(video)
  video.pause()
}

const isWatchPage = (): boolean => window.location.pathname === '/watch'

const updateWatchBlock = (): void => {
  if (!isEnabled || !keywordRegex || !isWatchPage()) {
    clearWatchBlock()
    return
  }
  const text = getWatchText()
  if (!text.trim()) {
    return
  }
  const currentVideoId = getCurrentVideoId()
  if (overrideVideoId && currentVideoId && overrideVideoId === currentVideoId) {
    clearWatchBlock()
    return
  }
  if (matchesKeyword(keywordRegex, text)) {
    applyWatchBlock()
    return
  }
  clearWatchBlock()
}

const scheduleScan = (): void => {
  if (scanScheduled) {
    return
  }
  scanScheduled = true
  window.setTimeout(() => {
    scanScheduled = false
    scanVideos()
    updateWatchBlock()
  }, 200)
}

const updateKeywords = (keywords: string[]): void => {
  keywordRegex = buildWholeWordRegex(keywords)
  scheduleScan()
}

const updateEnabled = (enabled: boolean): void => {
  isEnabled = enabled
  if (isEnabled) {
    scheduleScan()
    return
  }
  showAllHidden()
  clearWatchBlock()
}

const updateAction = (action: typeof blockAction): void => {
  blockAction = action
  restoreAllBlocked()
  if (isEnabled) {
    scheduleScan()
  }
}

const start = async (): Promise<void> => {
  const [keywords, enabled, action] = await Promise.all([
    getKeywords(),
    getEnabled(),
    getBlockAction(),
  ])
  updateKeywords(keywords)
  updateEnabled(enabled)
  updateAction(action)
  onKeywordsChanged(updateKeywords)
  onEnabledChanged(updateEnabled)
  onBlockActionChanged(updateAction)

  const observer = new MutationObserver(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href
      overrideVideoId = null
      clearWatchBlock()
    }
    scheduleScan()
  })
  observer.observe(document.documentElement, { childList: true, subtree: true })
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    void start()
  })
} else {
  void start()
}
