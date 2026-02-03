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

export default function App() {
  const [value, setValue] = useState('')
  const [status, setStatus] = useState('')
  const [enabled, setEnabledState] = useState(true)
  const [blockAction, setBlockActionState] = useState('hide')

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
      setStatus('Empty input')
      return
    }

    const normalized = trimmed.toLowerCase()
    const current = await getKeywords()
    const exists = current.includes(normalized)

    await addKeyword(trimmed)
    setStatus(exists ? 'Already exists' : 'Added')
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
        <div className="popup-title">News Blocker</div>
        <div className="popup-subtitle">Quick add keyword</div>
      </header>

      <label className="toggle-row" htmlFor="toggle-enabled">
        <span>Blocking enabled</span>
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
        <span>Blocking style</span>
        <select
          className="popup-select"
          value={blockAction}
          onChange={(event) => handleActionChange(event.target.value)}
        >
          <option value="hide">Hide</option>
          <option value="blur">Blur</option>
          <option value="emoji">Emoji block</option>
        </select>
      </div>

      <label className="popup-label" htmlFor="keyword-input">
        Keyword or phrase
      </label>
      <input
        id="keyword-input"
        className="popup-input"
        type="text"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="e.g. breaking news"
      />

      <div className="popup-actions">
        <button className="primary-button" onClick={handleAdd} disabled={!value.trim()}>
          Add
        </button>
        <button className="link-button" onClick={openSettings}>
          Open settings
        </button>
      </div>

      {status && <div className="popup-status">{status}</div>}
    </div>
  )
}
