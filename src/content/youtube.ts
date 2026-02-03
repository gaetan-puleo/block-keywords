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

const BLOCKED_ATTR = getBlockedAttr()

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

let keywordRegex: RegExp | null = null
let isEnabled = true
let blockAction: 'hide' | 'blur' | 'emoji' = 'hide'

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

const updateKeywords = (keywords: string[]): void => {
  keywordRegex = buildWholeWordRegex(keywords)
  scanVideos()
}

const updateEnabled = (enabled: boolean): void => {
  isEnabled = enabled
  if (isEnabled) {
    scanVideos()
    return
  }
  showAllHidden()
}

const updateAction = (action: typeof blockAction): void => {
  blockAction = action
  restoreAllBlocked()
  if (isEnabled) {
    scanVideos()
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

  const observer = new MutationObserver(() => scanVideos())
  observer.observe(document.documentElement, { childList: true, subtree: true })
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    void start()
  })
} else {
  void start()
}
