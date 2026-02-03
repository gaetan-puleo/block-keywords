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

export default function App() {
  const [textValue, setTextValue] = useState('')
  const [status, setStatus] = useState('')
  const [enabled, setEnabledState] = useState(true)
  const [blockAction, setBlockActionState] = useState('hide')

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
    setStatus('Saved')
  }

  const handleReset = async () => {
    await setKeywords([])
    setTextValue('')
    setStatus('Cleared')
  }

  const handleToggle = async () => {
    const next = !enabled
    setEnabledState(next)
    await setEnabled(next)
  }

  return (
    <div className="settings">
      <header className="settings-header">
        <div>
          <h1>News Blocker</h1>
          <p>Manage the full keyword list that triggers hiding.</p>
        </div>
        <div className="settings-count">{keywordCount} keywords</div>
      </header>

      <section className="settings-card">
        <div className="settings-toggle">
          <div>
            <div className="settings-toggle-title">Blocking enabled</div>
            <div className="settings-toggle-subtitle">Turn off to pause hiding everywhere.</div>
          </div>
          <label className="toggle">
            <input type="checkbox" checked={enabled} onChange={handleToggle} />
            <span className="toggle-track" aria-hidden="true" />
          </label>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row-title">Blocking style</div>
            <div className="settings-row-subtitle">Choose how matched content is handled.</div>
          </div>
          <select
            className="settings-select"
            value={blockAction}
            onChange={(event) => handleActionChange(event.target.value)}
          >
            <option value="hide">Hide</option>
            <option value="blur">Blur</option>
            <option value="emoji">Replace with emoji block</option>
          </select>
        </div>

        <label htmlFor="keywords" className="settings-label">
          Keywords or phrases (one per line)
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
          placeholder="e.g. breaking news\nworld politics\nheadline"
        />

        <div className="settings-actions">
          <button className="primary-button" onClick={handleSave}>
            Save
          </button>
          <button className="secondary-button" onClick={handleReset}>
            Reset
          </button>
          {status && <span className="settings-status">{status}</span>}
        </div>
      </section>
    </div>
  )
}
  const handleActionChange = async (value: string) => {
    setBlockActionState(value)
    await setBlockAction(value as 'hide' | 'blur' | 'emoji')
  }
