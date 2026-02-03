import type { BlockAction } from './keywordStore'
import { getUiStrings } from './i18n'

const BLOCKED_ATTR = 'data-news-blocker-hidden'
const PLACEHOLDER_ATTR = 'data-news-blocker-placeholder'
const ORIGINAL_DISPLAY = 'data-news-blocker-display'
const ORIGINAL_FILTER = 'data-news-blocker-filter'
const ORIGINAL_POINTER = 'data-news-blocker-pointer'
const ORIGINAL_USER_SELECT = 'data-news-blocker-user-select'
const TARGET_ID = 'data-news-blocker-id'

let placeholderId = 0

export const getBlockedAttr = (): string => BLOCKED_ATTR

const ensureTargetId = (element: HTMLElement): string => {
  const existing = element.getAttribute(TARGET_ID)
  if (existing) {
    return existing
  }
  placeholderId += 1
  const id = `nb-${placeholderId}`
  element.setAttribute(TARGET_ID, id)
  return id
}

export const applyBlockAction = (element: HTMLElement, action: BlockAction): void => {
  if (element.getAttribute(BLOCKED_ATTR) === 'true') {
    return
  }

  element.setAttribute(BLOCKED_ATTR, 'true')

  if (action === 'hide') {
    element.setAttribute(ORIGINAL_DISPLAY, element.style.display || '')
    element.style.setProperty('display', 'none', 'important')
    return
  }

  if (action === 'blur') {
    element.setAttribute(ORIGINAL_FILTER, element.style.filter || '')
    element.setAttribute(ORIGINAL_POINTER, element.style.pointerEvents || '')
    element.setAttribute(ORIGINAL_USER_SELECT, element.style.userSelect || '')
    element.setAttribute('data-news-blocker-opacity', element.style.opacity || '')
    element.style.setProperty('filter', 'blur(12px)', 'important')
    element.style.setProperty('opacity', '0.35', 'important')
    element.style.setProperty('pointer-events', 'none', 'important')
    element.style.setProperty('user-select', 'none', 'important')
    return
  }

  if (action === 'emoji') {
    const id = ensureTargetId(element)
    const ui = getUiStrings().blockAction
    element.setAttribute(ORIGINAL_DISPLAY, element.style.display || '')
    element.style.setProperty('display', 'none', 'important')

    const placeholder = document.createElement('div')
    placeholder.setAttribute(PLACEHOLDER_ATTR, id)
    placeholder.style.border = '1px dashed #d8d3c7'
    placeholder.style.borderRadius = '12px'
    placeholder.style.padding = '12px 14px'
    placeholder.style.margin = '8px 0'
    placeholder.style.background = '#fffaf2'
    placeholder.style.color = '#6a7170'
    placeholder.style.fontSize = '13px'
    placeholder.style.display = 'flex'
    placeholder.style.alignItems = 'center'
    placeholder.style.gap = '8px'
    placeholder.innerHTML = `<span aria-hidden="true">🧱</span><span>${ui.blockedContent}</span>`

    element.insertAdjacentElement('beforebegin', placeholder)
  }
}

export const restoreAllBlocked = (): void => {
  const placeholders = document.querySelectorAll<HTMLElement>(`[${PLACEHOLDER_ATTR}]`)
  placeholders.forEach((node) => node.remove())

  const hidden = document.querySelectorAll<HTMLElement>(`[${BLOCKED_ATTR}="true"]`)
  hidden.forEach((element) => {
    element.removeAttribute(BLOCKED_ATTR)

    const display = element.getAttribute(ORIGINAL_DISPLAY)
    if (display !== null) {
      element.style.display = display
      element.removeAttribute(ORIGINAL_DISPLAY)
    } else {
      element.style.removeProperty('display')
    }

    const filter = element.getAttribute(ORIGINAL_FILTER)
    if (filter !== null) {
      element.style.filter = filter
      element.removeAttribute(ORIGINAL_FILTER)
    } else {
      element.style.removeProperty('filter')
    }

    const pointer = element.getAttribute(ORIGINAL_POINTER)
    if (pointer !== null) {
      element.style.pointerEvents = pointer
      element.removeAttribute(ORIGINAL_POINTER)
    } else {
      element.style.removeProperty('pointer-events')
    }

    const userSelect = element.getAttribute(ORIGINAL_USER_SELECT)
    if (userSelect !== null) {
      element.style.userSelect = userSelect
      element.removeAttribute(ORIGINAL_USER_SELECT)
    } else {
      element.style.removeProperty('user-select')
    }

    const opacity = element.getAttribute('data-news-blocker-opacity')
    if (opacity !== null) {
      element.style.opacity = opacity
      element.removeAttribute('data-news-blocker-opacity')
    } else {
      element.style.removeProperty('opacity')
    }
  })
}
