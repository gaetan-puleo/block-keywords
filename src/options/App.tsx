import { useEffect, useMemo, useState } from 'react'
import {
  getBlockAction,
  getEnabled,
  getKeywords,
  normalizeKeywords,
  setBlockAction,
  setEnabled,
  setKeywords,
} from '@/shared/keywordStore'
import './App.css'
import { getUiStrings } from '@/shared/i18n'

export default function App() {
  const [textValue, setTextValue] = useState('')
  const [status, setStatus] = useState('')
  const [enabled, setEnabledState] = useState(true)
  const [blockAction, setBlockActionState] = useState('hide')
  const ui = getUiStrings().options

  useEffect(() => {
    const loadKeywords = async () => {
      const [keywords, currentEnabled, currentAction] = await Promise.all([
        getKeywords(),
        getEnabled(),
        getBlockAction(),
      ])
      setTextValue(keywords.join('\n'))
      setEnabledState(currentEnabled)
      setBlockActionState(currentAction)
    }
    void loadKeywords()
  }, [])

  const keywordCount = useMemo(() => {
    const lines = textValue.split('\n')
    return normalizeKeywords(lines).length
  }, [textValue])

  const handleSave = async () => {
    const lines = textValue.split('\n')
    await setKeywords(lines)
    setStatus(ui.statusSaved)
  }

  const handleReset = async () => {
    await setKeywords([])
    setTextValue('')
    setStatus(ui.statusCleared)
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
    <div className="settings">
      <header className="settings-header">
        <div>
          <h1>{ui.title}</h1>
          <p>{ui.subtitle}</p>
        </div>
        <div className="settings-count">
          {keywordCount} {ui.keywordCount}
        </div>
      </header>

      <section className="settings-card">
        <div className="settings-toggle">
          <div>
            <div className="settings-toggle-title">{ui.blockingEnabled}</div>
            <div className="settings-toggle-subtitle">{ui.blockingEnabledHint}</div>
          </div>
          <label className="toggle">
            <input type="checkbox" checked={enabled} onChange={handleToggle} />
            <span className="toggle-track" aria-hidden="true" />
          </label>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row-title">{ui.blockingStyle}</div>
            <div className="settings-row-subtitle">{ui.blockingStyleHint}</div>
          </div>
          <select
            className="settings-select"
            value={blockAction}
            onChange={(event) => handleActionChange(event.target.value)}
          >
            <option value="hide">{ui.hide}</option>
            <option value="blur">{ui.blur}</option>
            <option value="emoji">{ui.emoji}</option>
          </select>
        </div>

        <label htmlFor="keywords" className="settings-label">
          {ui.keywordsLabel}
        </label>
        <textarea
          id="keywords"
          className="settings-textarea"
          rows={14}
          value={textValue}
          onChange={(event) => {
            setTextValue(event.target.value)
            setStatus('')
          }}
          placeholder={ui.keywordsPlaceholder}
        />

        <div className="settings-actions">
          <button className="primary-button" onClick={handleSave}>
            {ui.save}
          </button>
          <button className="secondary-button" onClick={handleReset}>
            {ui.reset}
          </button>
          {status && <span className="settings-status">{status}</span>}
        </div>
      </section>
    </div>
  )
}
