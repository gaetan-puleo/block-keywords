const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const buildWholeWordRegex = (keywords: string[]): RegExp | null => {
  if (keywords.length === 0) {
    return null
  }
  const pattern = keywords.map(escapeRegExp).join('|')
  return new RegExp(`\\b(?:${pattern})\\b`, 'i')
}

export const matchesKeyword = (regex: RegExp | null, text: string): boolean => {
  if (!regex) {
    return false
  }
  return regex.test(text)
}
