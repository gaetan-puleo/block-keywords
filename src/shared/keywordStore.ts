export type KeywordList = string[]

const STORAGE_KEY = 'keywords'
const ENABLED_KEY = 'enabled'
const ACTION_KEY = 'blockAction'

export type BlockAction = 'hide' | 'blur' | 'emoji'

const normalizeKeyword = (value: string): string => value.trim().toLowerCase()

export const normalizeKeywords = (list: KeywordList): KeywordList => {
  const unique = new Set<string>()
  for (const item of list) {
    const normalized = normalizeKeyword(item)
    if (normalized.length > 0) {
      unique.add(normalized)
    }
  }
  return Array.from(unique)
}

export const getKeywords = async (): Promise<KeywordList> => {
  const result = await chrome.storage.sync.get({ [STORAGE_KEY]: [] })
  return normalizeKeywords(result[STORAGE_KEY] as KeywordList)
}

export const getEnabled = async (): Promise<boolean> => {
  const result = await chrome.storage.sync.get({ [ENABLED_KEY]: true })
  return Boolean(result[ENABLED_KEY])
}

export const getBlockAction = async (): Promise<BlockAction> => {
  const result = await chrome.storage.sync.get({ [ACTION_KEY]: 'hide' })
  return result[ACTION_KEY] as BlockAction
}

export const setKeywords = async (keywords: KeywordList): Promise<void> => {
  const normalized = normalizeKeywords(keywords)
  await chrome.storage.sync.set({ [STORAGE_KEY]: normalized })
}

export const setEnabled = async (enabled: boolean): Promise<void> => {
  await chrome.storage.sync.set({ [ENABLED_KEY]: enabled })
}

export const setBlockAction = async (action: BlockAction): Promise<void> => {
  await chrome.storage.sync.set({ [ACTION_KEY]: action })
}

export const addKeyword = async (keyword: string): Promise<KeywordList> => {
  const current = await getKeywords()
  const normalized = normalizeKeyword(keyword)
  if (normalized.length === 0) {
    return current
  }
  if (current.includes(normalized)) {
    return current
  }
  const updated = [...current, normalized]
  await chrome.storage.sync.set({ [STORAGE_KEY]: updated })
  return updated
}

export const onKeywordsChanged = (handler: (keywords: KeywordList) => void): void => {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'sync') {
      return
    }
    const change = changes[STORAGE_KEY]
    if (!change) {
      return
    }
    handler(normalizeKeywords(change.newValue ?? []))
  })
}

export const onEnabledChanged = (handler: (enabled: boolean) => void): void => {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'sync') {
      return
    }
    const change = changes[ENABLED_KEY]
    if (!change) {
      return
    }
    handler(Boolean(change.newValue))
  })
}

export const onBlockActionChanged = (handler: (action: BlockAction) => void): void => {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'sync') {
      return
    }
    const change = changes[ACTION_KEY]
    if (!change) {
      return
    }
    handler(change.newValue as BlockAction)
  })
}
