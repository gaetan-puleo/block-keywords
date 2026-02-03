export type KeywordList = string[]

const STORAGE_KEY = 'keywords'
const ENABLED_KEY = 'enabled'
const ACTION_KEY = 'blockAction'
const STORAGE_AREA_KEY = 'storageArea'

type StorageArea = 'sync' | 'local'

export type BlockAction = 'hide' | 'blur' | 'emoji'

const DEFAULT_KEYWORDS: KeywordList = []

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

const getFromArea = async (area: StorageArea, key: string, fallback: unknown) =>
  new Promise<Record<string, unknown>>((resolve, reject) => {
    chrome.storage[area].get({ [key]: fallback }, (result) => {
      const error = chrome.runtime.lastError
      if (error) {
        reject(error)
        return
      }
      resolve(result)
    })
  })

const setInArea = async (area: StorageArea, data: Record<string, unknown>) =>
  new Promise<void>((resolve, reject) => {
    chrome.storage[area].set(data, () => {
      const error = chrome.runtime.lastError
      if (error) {
        reject(error)
        return
      }
      resolve()
    })
  })

const getStorageArea = async (): Promise<StorageArea> => {
  const [localResult, syncResult] = await Promise.all([
    getFromArea('local', STORAGE_AREA_KEY, null).catch(() => ({ [STORAGE_AREA_KEY]: null })),
    getFromArea('sync', STORAGE_AREA_KEY, null).catch(() => ({ [STORAGE_AREA_KEY]: null })),
  ])
  const localValue = localResult[STORAGE_AREA_KEY] as StorageArea | null
  const syncValue = syncResult[STORAGE_AREA_KEY] as StorageArea | null
  return localValue ?? syncValue ?? 'sync'
}

const setStorageArea = async (area: StorageArea): Promise<void> => {
  await Promise.all([
    setInArea('local', { [STORAGE_AREA_KEY]: area }).catch(() => undefined),
    setInArea('sync', { [STORAGE_AREA_KEY]: area }).catch(() => undefined),
  ])
}

const shouldUseLocal = (keywords: KeywordList): boolean => {
  const payload = JSON.stringify({ [STORAGE_KEY]: keywords })
  return payload.length > 90000
}

export const getKeywords = async (): Promise<KeywordList> => {
  const storageArea = await getStorageArea()
  const fallback = storageArea === 'sync' ? DEFAULT_KEYWORDS : []
  const result = await getFromArea(storageArea, STORAGE_KEY, fallback).catch(() => ({ [STORAGE_KEY]: fallback }))
  const list = result[STORAGE_KEY] as KeywordList
  if (list && list.length > 0) {
    return normalizeKeywords(list)
  }
  if (storageArea !== 'local') {
    const localResult = await getFromArea('local', STORAGE_KEY, []).catch(() => ({ [STORAGE_KEY]: [] }))
    return normalizeKeywords(localResult[STORAGE_KEY] as KeywordList)
  }
  return normalizeKeywords(list ?? [])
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
  const preferredArea: StorageArea = shouldUseLocal(normalized) ? 'local' : 'sync'
  try {
    await setInArea(preferredArea, { [STORAGE_KEY]: normalized })
    await setStorageArea(preferredArea)
  } catch (error) {
    if (preferredArea !== 'local') {
      await setInArea('local', { [STORAGE_KEY]: normalized })
      await setStorageArea('local')
      return
    }
    throw error
  }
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
  await setKeywords(updated)
  return updated
}

export const onKeywordsChanged = (handler: (keywords: KeywordList) => void): void => {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'sync' && areaName !== 'local') {
      return
    }
    const change = changes[STORAGE_KEY]
    if (!change) {
      return
    }
    const nextList = Array.isArray(change.newValue) ? change.newValue : []
    handler(normalizeKeywords(nextList))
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
