import { useEffect, useRef, useState } from 'react'
import { POPULAR_LANGUAGES } from '../storage/languages'

export function LinkPopover({
  initialUrl = '',
  initialTitle = '',
  onInsert,
  onCancel,
}: {
  initialUrl?: string
  initialTitle?: string
  onInsert: (url: string, title: string) => void
  onCancel: () => void
}) {
  const [url, setUrl] = useState(initialUrl)
  const [title, setTitle] = useState(initialTitle)
  const urlInputRef = useRef<HTMLInputElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (initialUrl && !initialTitle) {
      titleInputRef.current?.focus()
    } else {
      urlInputRef.current?.focus()
    }
  }, [initialUrl, initialTitle])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onCancel()
      }
    }
    const handleClickOutside = (e: Event) => {
      const target = (e as MouseEvent).composedPath?.()[0] as Node | null ?? (e as Event).target as Node | null
      if (popoverRef.current && !popoverRef.current.contains(target)) {
        onCancel()
      }
    }
    const root = popoverRef.current?.getRootNode() ?? document
    window.addEventListener('keydown', handleKeyDown)
    root.addEventListener('mousedown', handleClickOutside)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      root.removeEventListener('mousedown', handleClickOutside)
    }
  }, [onCancel])

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault()
    let cleanUrl = url.trim()
    if (!cleanUrl) return
    if (!/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = 'https://' + cleanUrl
    }
    onInsert(cleanUrl, title.trim())
  }

  return (
    <div
      ref={popoverRef}
      className="dn-popover"
      role="dialog"
      aria-label="Insert Link"
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="dn-popover-title">
        <span>Insert Link</span>
      </div>
      <form onSubmit={handleSubmit} className="dn-popover-form">
        <div className="dn-popover-row">
          <label className="dn-popover-label" htmlFor="dn-link-url">
            Link URL
          </label>
          <input
            id="dn-link-url"
            ref={urlInputRef}
            type="text"
            className="dn-popover-input"
            placeholder="https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </div>
        <div className="dn-popover-row">
          <label className="dn-popover-label" htmlFor="dn-link-title">
            Link Title (optional)
          </label>
          <input
            id="dn-link-title"
            ref={titleInputRef}
            type="text"
            className="dn-popover-input"
            placeholder="e.g. Reference, Documentation"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="dn-popover-actions">
          <button
            type="button"
            className="dn-popover-btn dn-popover-btn-cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="dn-popover-btn dn-popover-btn-submit"
            disabled={!url.trim()}
          >
            Insert Link
          </button>
        </div>
      </form>
    </div>
  )
}

export function CodePopover({
  initialLang = 'python',
  onInsert,
  onCancel,
}: {
  initialLang?: string
  onInsert: (code: string, lang: string) => void
  onCancel: () => void
}) {
  const [lang, setLang] = useState(initialLang)
  const [code, setCode] = useState('')
  const codeTextareaRef = useRef<HTMLTextAreaElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    codeTextareaRef.current?.focus()
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onCancel()
      }
    }
    const handleClickOutside = (e: Event) => {
      const target = (e as MouseEvent).composedPath?.()[0] as Node | null ?? (e as Event).target as Node | null
      if (popoverRef.current && !popoverRef.current.contains(target)) {
        onCancel()
      }
    }
    const root = popoverRef.current?.getRootNode() ?? document
    window.addEventListener('keydown', handleKeyDown)
    root.addEventListener('mousedown', handleClickOutside)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      root.removeEventListener('mousedown', handleClickOutside)
    }
  }, [onCancel])

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault()
    const cleanCode = code.trim()
    if (!cleanCode) return
    onInsert(cleanCode, lang)
  }

  const handleKeyDownTextarea = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div
      ref={popoverRef}
      className="dn-popover dn-code-popover"
      role="dialog"
      aria-label="Insert Code Snippet"
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="dn-popover-title">
        <span>Insert Code Snippet</span>
        <select
          className="dn-card-lang-select"
          value={lang}
          onChange={(e) => setLang(e.target.value)}
          aria-label="Snippet Language"
        >
          {POPULAR_LANGUAGES.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>
      </div>
      <form onSubmit={handleSubmit} className="dn-popover-form">
        <div className="dn-popover-row">
          <textarea
            ref={codeTextareaRef}
            className="dn-popover-textarea"
            placeholder="Paste or type code snippet..."
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={handleKeyDownTextarea}
            rows={5}
          />
        </div>
        <div className="dn-popover-actions">
          <button
            type="button"
            className="dn-popover-btn dn-popover-btn-cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="dn-popover-btn dn-popover-btn-submit"
            disabled={!code.trim()}
          >
            Insert Code
          </button>
        </div>
      </form>
    </div>
  )
}
