import { getBlockAction, getEnabled, getKeywords, onBlockActionChanged, onEnabledChanged, onKeywordsChanged } from '@/shared/keywordStore'
import { buildWholeWordRegex, matchesKeyword } from '@/shared/keywordMatcher'
import { applyBlockAction, getBlockedAttr, restoreAllBlocked } from '@/shared/blockAction'

const BLOCKED_ATTR = getBlockedAttr()

const isExcludedHost = (hostname: string): boolean => {
  return hostname.includes('reddit.com') || hostname.includes('youtube.com')
}

const SECTION_TAGS = new Set(['SECTION', 'ARTICLE', 'MAIN'])
const SECONDARY_SECTION_TAGS = new Set(['ASIDE', 'NAV'])
const FALLBACK_TAGS = new Set(['DIV', 'LI', 'UL', 'OL'])
const EXCLUDED_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'HEAD', 'TITLE', 'META', 'LINK', 'SVG'])

const isVisibleElement = (element: HTMLElement): boolean => {
  const style = window.getComputedStyle(element)
  return style.display !== 'none' && style.visibility !== 'hidden'
}

const findSectionContainer = (start: HTMLElement): HTMLElement => {
  let node: HTMLElement | null = start
  let sectionCandidate: HTMLElement | null = null
  let fallbackCandidate: HTMLElement | null = null

  while (node && node !== document.body) {
    const tag = node.tagName
    if (SECTION_TAGS.has(tag)) {
      sectionCandidate = node
    } else if (!sectionCandidate && SECONDARY_SECTION_TAGS.has(tag)) {
      sectionCandidate = node
    }
    if (!fallbackCandidate && FALLBACK_TAGS.has(tag)) {
      fallbackCandidate = node
    }
    node = node.parentElement
  }

  return sectionCandidate ?? fallbackCandidate ?? start
}

const hideElement = (element: HTMLElement): void => {
  applyBlockAction(element, blockAction)
}

const getTextNodes = (root: Node): Text[] => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => {
      if (!node.nodeValue || !node.nodeValue.trim()) {
        return NodeFilter.FILTER_REJECT
      }
      const parent = node.parentElement
      if (!parent) {
        return NodeFilter.FILTER_REJECT
      }
      if (EXCLUDED_TAGS.has(parent.tagName)) {
        return NodeFilter.FILTER_REJECT
      }
      if (parent.closest(`[${BLOCKED_ATTR}="true"]`)) {
        return NodeFilter.FILTER_REJECT
      }
      if (!isVisibleElement(parent)) {
        return NodeFilter.FILTER_REJECT
      }
      return NodeFilter.FILTER_ACCEPT
    },
  })

  const nodes: Text[] = []
  let current = walker.nextNode()
  while (current) {
    nodes.push(current as Text)
    current = walker.nextNode()
  }
  return nodes
}

let keywordRegex: RegExp | null = null
let scanScheduled = false
let isEnabled = true
let blockAction: 'hide' | 'blur' | 'emoji' = 'hide'

const scanDocument = (): void => {
  if (!keywordRegex || !isEnabled) {
    return
  }
  const textNodes = getTextNodes(document.body)
  for (const node of textNodes) {
    const text = node.nodeValue ?? ''
    if (!matchesKeyword(keywordRegex, text)) {
      continue
    }
    const parent = node.parentElement
    if (!parent) {
      continue
    }
    const section = findSectionContainer(parent)
    hideElement(section)
  }
}

const scheduleScan = (): void => {
  if (scanScheduled) {
    return
  }
  scanScheduled = true
  window.setTimeout(() => {
    scanScheduled = false
    scanDocument()
  }, 250)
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
  restoreAllBlocked()
}

const updateAction = (action: typeof blockAction): void => {
  blockAction = action
  restoreAllBlocked()
  if (isEnabled) {
    scheduleScan()
  }
}

const start = async (): Promise<void> => {
  if (isExcludedHost(window.location.hostname)) {
    return
  }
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

  const observer = new MutationObserver(() => scheduleScan())
  observer.observe(document.documentElement, { childList: true, subtree: true })
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    void start()
  })
} else {
  void start()
}
