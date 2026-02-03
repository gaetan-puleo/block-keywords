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

  if (blockAction === 'blur') {
    return
  }

  const hideDivider = (node: Element | null) => {
    if (!node) {
      return
    }
    let sibling = node.nextElementSibling
    while (sibling) {
      if (sibling.tagName === 'HR' && sibling.classList.contains('list-divider-line')) {
        const divider = sibling as HTMLElement
        divider.setAttribute(BLOCKED_ATTR, 'true')
        divider.style.setProperty('display', 'none', 'important')
        break
      }
      if (
        sibling.matches(
          'search-telemetry-tracker, shreddit-post, article, div[data-testid="post-container"], div[data-testid="search-post-unit"], div[data-testid="search-post-with-content-preview"]',
        )
      ) {
        break
      }
      sibling = sibling.nextElementSibling
    }
  }

  hideDivider(element)
  hideDivider(element.parentElement)
  hideDivider(element.parentElement?.parentElement ?? null)
}

const getHideTarget = (element: HTMLElement): HTMLElement => {
  const tracker = element.closest('search-telemetry-tracker')
  if (!tracker) {
    return element
  }
  let current: HTMLElement = tracker
  while (current.parentElement?.tagName === 'SEARCH-TELEMETRY-TRACKER') {
    current = current.parentElement
  }
  return current
}

const showAllHidden = (): void => {
  restoreAllBlocked()
}

const getPostText = (element: HTMLElement): string => {
  const title = element.querySelector('h1, h2, h3, a[data-click-id="body"]')?.textContent ?? ''
  const subreddit = element.querySelector('a[href^="/r/"]')?.textContent ?? ''
  const meta = element.querySelector('[data-testid="post-title"], [data-testid="post-content"]')?.textContent ?? ''
  return `${title} ${subreddit} ${meta} ${element.innerText}`.toLowerCase()
}

const shouldCheckSidebarLink = (link: HTMLAnchorElement): boolean => {
  if (link.closest('nav, aside')) {
    return true
  }
  if (link.closest('[data-testid="subreddit-list"]')) {
    return true
  }
  return false
}

let keywordRegex: RegExp | null = null
let isEnabled = true
let blockAction: 'hide' | 'blur' | 'emoji' = 'hide'

const processPosts = (): void => {
  if (!keywordRegex || !isEnabled) {
    return
  }
  const selectors = [
    'shreddit-post',
    'article',
    'div[data-testid="post-container"]',
    'div[data-testid="search-result"]',
    'div[data-testid="search-post-with-content-preview"]',
    'div[data-testid="search-post-unit"]',
    'div[data-id="search-media-post-unit"]',
  ]
  const elements = document.querySelectorAll<HTMLElement>(selectors.join(','))
  for (const element of elements) {
    if (element.getAttribute(BLOCKED_ATTR) === 'true') {
      continue
    }
    const text = getPostText(element)
    if (matchesKeyword(keywordRegex, text)) {
      const container = getHideTarget(element)
      hideElement(container)
    }
  }
}

const processSidebarSubreddits = (): void => {
  if (!keywordRegex || !isEnabled) {
    return
  }
  const links = document.querySelectorAll<HTMLAnchorElement>('a[data-testid="subreddit-link"], a[href^="/r/"]')
  for (const link of links) {
    if (!shouldCheckSidebarLink(link)) {
      continue
    }
    const container = link.closest('li, div, tr') ?? link
    if (container.getAttribute(BLOCKED_ATTR) === 'true') {
      continue
    }
    const text = (link.textContent ?? '').toLowerCase()
    if (matchesKeyword(keywordRegex, text)) {
      hideElement(container)
    }
  }
}

const scan = (): void => {
  processPosts()
  processSidebarSubreddits()
}

const updateKeywords = (keywords: string[]): void => {
  keywordRegex = buildWholeWordRegex(keywords)
  scan()
}

const updateEnabled = (enabled: boolean): void => {
  isEnabled = enabled
  if (isEnabled) {
    scan()
    return
  }
  showAllHidden()
}

const updateAction = (action: typeof blockAction): void => {
  blockAction = action
  restoreAllBlocked()
  if (isEnabled) {
    scan()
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

  const observer = new MutationObserver(() => scan())
  observer.observe(document.documentElement, { childList: true, subtree: true })
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    void start()
  })
} else {
  void start()
}
