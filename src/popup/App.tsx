import { useEffect, useState } from 'react'
import {
  addKeyword,
  getBlockAction,
  getEnabled,
  getKeywords,
  onBlockActionChanged,
  onEnabledChanged,
  setBlockAction,
  setEnabled,
} from '@/shared/keywordStore'
import './App.css'
import { getUiStrings } from '@/shared/i18n'

export default function App() {
  const [value, setValue] = useState('')
  const [status, setStatus] = useState('')
  const [enabled, setEnabledState] = useState(true)
  const [blockAction, setBlockActionState] = useState('hide')
  const ui = getUiStrings().popup

  useEffect(() => {
    const loadSettings = async () => {
      const [currentEnabled, currentAction] = await Promise.all([getEnabled(), getBlockAction()])
      setEnabledState(currentEnabled)
      setBlockActionState(currentAction)
    }
    void loadSettings()

    onEnabledChanged(setEnabledState)
    onBlockActionChanged(setBlockActionState)
  }, [])

  const handleAdd = async () => {
    const trimmed = value.trim()
    if (!trimmed) {
      setStatus(ui.statusEmpty)
      return
    }

    const normalized = trimmed.toLowerCase()
    const current = await getKeywords()
    const exists = current.includes(normalized)

    await addKeyword(trimmed)
    setStatus(exists ? ui.statusExists : ui.statusAdded)
    setValue('')
  }

  const openSettings = () => {
    chrome.runtime.openOptionsPage()
  }

  const handleToggle = async () => {
    const next = !enabled
    setEnabledState(next)
    await setEnabled(next)
  }

  const handleActionChange = async (value: string) => {
    setBlockActionState(value)
    await setBlockAction(value as 'hide' | 'blur' | 'emoji')
  }

  return (
    <div className="popup">
      <header className="popup-header">
        <div className="popup-title">{ui.title}</div>
        <div className="popup-subtitle">{ui.subtitle}</div>
      </header>

      <label className="toggle-row" htmlFor="toggle-enabled">
        <span>{ui.blockingEnabled}</span>
        <input
          id="toggle-enabled"
          className="toggle-input"
          type="checkbox"
          checked={enabled}
          onChange={handleToggle}
        />
        <span className="toggle-track" aria-hidden="true" />
      </label>

      <div className="popup-row">
        <span>{ui.blockingStyle}</span>
        <select
          className="popup-select"
          value={blockAction}
          onChange={(event) => handleActionChange(event.target.value)}
        >
          <option value="hide">{ui.hide}</option>
          <option value="blur">{ui.blur}</option>
          <option value="emoji">{ui.emoji}</option>
        </select>
      </div>

      <label className="popup-label" htmlFor="keyword-input">
        {ui.keywordLabel}
      </label>
      <input
        id="keyword-input"
        className="popup-input"
        type="text"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={ui.keywordPlaceholder}
      />

      <div className="popup-actions">
        <button className="primary-button" onClick={handleAdd} disabled={!value.trim()}>
          {ui.add}
        </button>
        <button className="link-button" onClick={openSettings}>
          {ui.openSettings}
        </button>
      </div>

      {status && <div className="popup-status">{status}</div>}
    </div>
  )
}
