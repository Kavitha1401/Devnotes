import { useLayoutEffect, useRef, useState } from 'react'
import { POPULAR_LANGUAGES, SNIPPET_LANG_KEY } from '../storage/languages'
import { LinkPopover } from './EditorPopovers'
import { NoteContentView } from './NoteContentView'
import type { NoteCategory } from '../storage/types'

type TextSegment = {
  id: string
  type: 'text'
  text: string
}

type CodeSegment = {
  id: string
  type: 'code'
  lang: string
  code: string
}

type NoteSegment = TextSegment | CodeSegment

let segmentUid = 0
function nextSegmentId(prefix: string): string {
  segmentUid += 1
  return `${prefix}-u${segmentUid}`
}

function parseNoteSegments(body: string): NoteSegment[] {
  const lines = body.split('\n')
  const segments: NoteSegment[] = []
  let currentTextLines: string[] = []
  let inCode = false
  let codeLang = 'python'
  let codeLines: string[] = []
  let counter = 0

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const codeMatch = line.match(/^\s*```([\w+#.-]*)/)

    if (inCode) {
      if (line.trim().startsWith('```')) {
        segments.push({
          id: `code-${counter++}`,
          type: 'code',
          lang: codeLang || 'python',
          code: codeLines.join('\n'),
        })
        inCode = false
        codeLang = 'python'
        codeLines = []
      } else {
        codeLines.push(line)
      }
      continue
    }

    if (codeMatch) {
      if (currentTextLines.length > 0) {
        const text = currentTextLines.join('\n')
        segments.push({
          id: `text-${counter++}`,
          type: 'text',
          text,
        })
        currentTextLines = []
      }
      inCode = true
      codeLang = codeMatch[1] || 'python'
      codeLines = []
      continue
    }

    currentTextLines.push(line)
  }

  if (inCode) {
    segments.push({
      id: `code-${counter++}`,
      type: 'code',
      lang: codeLang || 'python',
      code: codeLines.join('\n'),
    })
  } else if (currentTextLines.length > 0) {
    segments.push({
      id: `text-${counter++}`,
      type: 'text',
      text: currentTextLines.join('\n'),
    })
  }

  if (segments.length === 0) {
    segments.push({
      id: `text-${counter++}`,
      type: 'text',
      text: '',
    })
  }

  return segments
}

function serializeSegments(segments: NoteSegment[]): string {
  return segments
    .map((seg) => {
      if (seg.type === 'code') {
        const lang = seg.lang || 'python'
        return `\`\`\`${lang}\n${seg.code}\n\`\`\``
      }
      return seg.text
    })
    .join('\n\n')
    .replace(/\n{3,}/g, '\n\n')
}

const LINK_FINDER_REGEX = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<)\]]+)/g

type ExtractedLink = { label: string; url: string; raw: string; segmentId: string; hasCustomLabel: boolean }

function extractLinksFromSegments(segments: NoteSegment[]): ExtractedLink[] {
  const links: ExtractedLink[] = []
  for (const seg of segments) {
    if (seg.type !== 'text') continue
    let match: RegExpExecArray | null
    const regex = new RegExp(LINK_FINDER_REGEX)
    while ((match = regex.exec(seg.text)) !== null) {
      if (match[1] && match[2]) {
        links.push({ label: match[1], url: match[2], raw: match[0], segmentId: seg.id, hasCustomLabel: true })
      } else if (match[3]) {
        try {
          const host = new URL(match[3]).hostname.replace(/^www\./, '')
          links.push({ label: host, url: match[3], raw: match[0], segmentId: seg.id, hasCustomLabel: false })
        } catch {
          links.push({ label: match[3], url: match[3], raw: match[0], segmentId: seg.id, hasCustomLabel: false })
        }
      }
    }
  }
  return links
}

function AutoGrowTextarea({
  value,
  placeholder,
  onChange,
  onFocus,
  onKeyDown,
  className,
}: {
  value: string
  placeholder: string
  onChange: (val: string) => void
  onFocus?: () => void
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void
  className: string
}) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${Math.max(34, el.scrollHeight)}px`
  }, [value])

  return (
    <textarea
      ref={ref}
      className={className}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      rows={1}
    />
  )
}

function CodeBlockWidget({
  segment,
  onUpdateCode,
  onUpdateLang,
  onRemove,
}: {
  segment: CodeSegment
  onUpdateCode: (code: string) => void
  onUpdateLang: (lang: string) => void
  onRemove: () => void
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [copied, setCopied] = useState(false)
  const [wrapped, setWrapped] = useState(false)

  useLayoutEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${Math.max(64, el.scrollHeight)}px`
  }, [segment.code, wrapped])

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation()
    void navigator.clipboard.writeText(segment.code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault()
      const textarea = e.currentTarget
      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const val = textarea.value
      const next = val.substring(0, start) + '  ' + val.substring(end)
      onUpdateCode(next)
      requestAnimationFrame(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 2
      })
    }
  }

  return (
    <div className="dn-teams-code-container" onClick={(e) => e.stopPropagation()}>
      <div className="dn-teams-code-header">
        <div className="dn-teams-code-header-left">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="dn-teams-code-icon">
            <polyline points="16 18 22 12 16 6" />
            <polyline points="8 6 2 12 8 18" />
          </svg>
          <select
            className="dn-teams-lang-select"
            value={segment.lang}
            onChange={(e) => onUpdateLang(e.target.value)}
            title="Snippet programming language"
            aria-label="Code language"
          >
            {POPULAR_LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
        <div className="dn-teams-code-header-right">
          <button
            type="button"
            className={`dn-teams-code-btn ${wrapped ? 'is-active' : ''}`}
            onClick={(e) => {
              e.stopPropagation()
              setWrapped((w) => !w)
            }}
            title={wrapped ? 'Disable word wrap' : 'Enable word wrap'}
            aria-label="Toggle word wrap"
            aria-pressed={wrapped}
          >
            Wrap
          </button>
          <button
            type="button"
            className={`dn-teams-code-btn ${copied ? 'copied' : ''}`}
            onClick={handleCopy}
            title="Copy code to clipboard"
            aria-label="Copy code"
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <button
            type="button"
            className="dn-teams-code-btn dn-teams-code-delete"
            onClick={onRemove}
            title="Delete code block"
            aria-label="Delete code block"
          >
            ✕
          </button>
        </div>
      </div>
      <textarea
        ref={textareaRef}
        className={`dn-teams-code-textarea ${wrapped ? 'is-wrapped' : ''}`}
        value={segment.code}
        placeholder="Write or paste code here..."
        spellCheck={false}
        onChange={(e) => onUpdateCode(e.target.value)}
        onKeyDown={handleKeyDown}
      />
    </div>
  )
}

export function TeamsNoteEditor({
  body,
  onChange,
  placeholder = 'Write a note...',
  category,
  compact = false,
  initialViewMode,
  viewMode: controlledViewMode,
  onViewModeChange,
  onToggleTask,
}: {
  body: string
  onChange: (body: string) => void
  placeholder?: string
  category?: NoteCategory
  compact?: boolean
  initialViewMode?: 'write' | 'preview'
  viewMode?: 'write' | 'preview'
  onViewModeChange?: (mode: 'write' | 'preview') => void
  onToggleTask?: (lineIndex: number, done: boolean) => void
}) {
  const [segments, setSegments] = useState<NoteSegment[]>(() => parseNoteSegments(body))
  const [lastSerialized, setLastSerialized] = useState(body)
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false)
  const [editingLink, setEditingLink] = useState<ExtractedLink | null>(null)
  const [activeTextId, setActiveTextId] = useState<string | null>(null)
  const [slashState, setSlashState] = useState<{ segmentId: string; query: string } | null>(null)
  const [slashIndex, setSlashIndex] = useState(0)
  const [uncontrolledViewMode, setUncontrolledViewMode] = useState<'write' | 'preview'>(() => {
    if (initialViewMode) return initialViewMode
    return body.trim().length > 0 ? 'preview' : 'write'
  })
  const [defaultLang, setDefaultLang] = useState<string>(() => {
    try {
      return localStorage.getItem(SNIPPET_LANG_KEY) || 'python'
    } catch {
      return 'python'
    }
  })

  const currentViewMode = controlledViewMode ?? uncontrolledViewMode

  const setViewMode = (mode: 'write' | 'preview') => {
    if (controlledViewMode === undefined) {
      setUncontrolledViewMode(mode)
    }
    onViewModeChange?.(mode)
  }

  // Sync incoming body updates if external change occurs
  if (body !== lastSerialized) {
    setLastSerialized(body)
    setSegments(parseNoteSegments(body))
  }

  const triggerChange = (newSegments: NoteSegment[]) => {
    setSegments(newSegments)
    const newBody = serializeSegments(newSegments)
    setLastSerialized(newBody)
    onChange(newBody)
  }

  const SLASH_COMMANDS = [
    { id: 'code' as const, label: '/code', desc: 'Insert code snippet' },
    { id: 'link' as const, label: '/link', desc: 'Insert clickable link' },
    { id: 'todo' as const, label: '/todo', desc: 'Insert checklist item' },
  ]

  const matchingSlashCommands = slashState
    ? SLASH_COMMANDS.filter((cmd) => cmd.id.startsWith(slashState.query.toLowerCase()))
    : []

  const handleUpdateText = (id: string, text: string) => {
    // Check if the last line is a slash command trigger (e.g. "/code", "/l", "/")
    const lastLine = text.split('\n').pop() ?? ''
    const slashMatch = lastLine.match(/^\/([a-zA-Z]*)$/)
    if (slashMatch) {
      setSlashState({ segmentId: id, query: slashMatch[1] })
      setSlashIndex(0)
    } else if (slashState?.segmentId === id) {
      setSlashState(null)
    }

    // If the user typed or pasted markdown with triple backticks, parse into segments automatically
    if (text.includes('```')) {
      setSlashState(null)
      const next: NoteSegment[] = []
      for (const seg of segments) {
        if (seg.id === id && seg.type === 'text') {
          next.push(...parseNoteSegments(text))
        } else {
          next.push(seg)
        }
      }
      triggerChange(next)
      return
    }
    const next = segments.map((seg) => (seg.id === id && seg.type === 'text' ? { ...seg, text } : seg))
    triggerChange(next)
  }

  const executeSlashCommand = (cmdId: 'code' | 'link' | 'todo') => {
    if (!slashState) return
    const segId = slashState.segmentId
    setSlashState(null)

    const stripSlashLine = (raw: string) => {
      const lines = raw.split('\n')
      lines.pop()
      return lines.join('\n')
    }

    if (cmdId === 'todo') {
      const next = segments.map((seg) => {
        if (seg.id === segId && seg.type === 'text') {
          const base = stripSlashLine(seg.text)
          const prefix = base ? `${base}\n` : ''
          return { ...seg, text: `${prefix}- [ ] ` }
        }
        return seg
      })
      triggerChange(next)
      return
    }

    if (cmdId === 'link') {
      const next = segments.map((seg) => (seg.id === segId && seg.type === 'text' ? { ...seg, text: stripSlashLine(seg.text) } : seg))
      triggerChange(next)
      setActiveTextId(segId)
      setEditingLink(null)
      setLinkPopoverOpen(true)
      return
    }

    if (cmdId === 'code') {
      const idx = segments.findIndex((s) => s.id === segId)
      const newCodeSeg: CodeSegment = { id: nextSegmentId('code'), type: 'code', lang: defaultLang, code: '' }
      const newTextSeg: TextSegment = { id: nextSegmentId('text'), type: 'text', text: '' }
      const updated = segments.map((seg) => (seg.id === segId && seg.type === 'text' ? { ...seg, text: stripSlashLine(seg.text) } : seg))
      if (idx !== -1) {
        updated.splice(idx + 1, 0, newCodeSeg, newTextSeg)
      } else {
        updated.push(newCodeSeg, newTextSeg)
      }
      triggerChange(updated)
    }
  }

  const handleTextareaKeyDown = (segId: string, e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (slashState?.segmentId === segId && matchingSlashCommands.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSlashIndex((i) => (i + 1) % matchingSlashCommands.length)
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSlashIndex((i) => (i - 1 + matchingSlashCommands.length) % matchingSlashCommands.length)
        return
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault()
        const cmd = matchingSlashCommands[slashIndex] ?? matchingSlashCommands[0]
        if (cmd) executeSlashCommand(cmd.id)
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        setSlashState(null)
        return
      }
    }

    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
      const key = e.key.toLowerCase()
      if (key === 'b' || key === 'e') {
        e.preventDefault()
        const marker = key === 'b' ? '**' : '`'
        const textarea = e.currentTarget
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const val = textarea.value
        const selectedText = val.slice(start, end)
        const nextVal = val.slice(0, start) + marker + selectedText + marker + val.slice(end)
        handleUpdateText(segId, nextVal)
        requestAnimationFrame(() => {
          const cursorPos = selectedText ? end + marker.length * 2 : start + marker.length
          textarea.selectionStart = textarea.selectionEnd = cursorPos
        })
      }
    }
  }

  const handleUpdateCode = (id: string, code: string) => {
    const next = segments.map((seg) => (seg.id === id && seg.type === 'code' ? { ...seg, code } : seg))
    triggerChange(next)
  }

  const handleUpdateLang = (id: string, lang: string) => {
    setDefaultLang(lang)
    try {
      localStorage.setItem(SNIPPET_LANG_KEY, lang)
    } catch { /* ignore */ }
    const next = segments.map((seg) => (seg.id === id && seg.type === 'code' ? { ...seg, lang } : seg))
    triggerChange(next)
  }

  const handleRemoveCode = (id: string) => {
    const next = segments.filter((seg) => seg.id !== id)
    if (!next.some((seg) => seg.type === 'text')) {
      next.push({ id: nextSegmentId('text'), type: 'text', text: '' })
    }
    triggerChange(next)
  }

  const handleAddCodeBlock = (e: React.MouseEvent) => {
    e.stopPropagation()
    const newCodeSeg: CodeSegment = {
      id: nextSegmentId('code'),
      type: 'code',
      lang: defaultLang,
      code: '',
    }
    const newTextSeg: TextSegment = {
      id: nextSegmentId('text'),
      type: 'text',
      text: '',
    }

    if (activeTextId) {
      const idx = segments.findIndex((s) => s.id === activeTextId)
      if (idx !== -1) {
        const next = [...segments]
        next.splice(idx + 1, 0, newCodeSeg, newTextSeg)
        triggerChange(next)
        return
      }
    }

    triggerChange([...segments, newCodeSeg, newTextSeg])
  }

  const handleInsertLink = (url: string, title: string) => {
    const cleanUrl = url.trim()
    const cleanTitle = title.trim()
    const insertion = cleanTitle ? `[${cleanTitle}](${cleanUrl})` : cleanUrl

    if (editingLink) {
      const next = segments.map((seg) => {
        if (seg.id === editingLink.segmentId && seg.type === 'text') {
          return { ...seg, text: seg.text.replace(editingLink.raw, insertion) }
        }
        return seg
      })
      triggerChange(next)
      setEditingLink(null)
      setLinkPopoverOpen(false)
      return
    }

    const targetId = activeTextId || segments.find((s) => s.type === 'text')?.id

    const next = segments.map((seg) => {
      if (seg.id === targetId && seg.type === 'text') {
        const text = seg.text
        const spaced = text && !text.endsWith(' ') && !text.endsWith('\n') ? `${text} ${insertion}` : `${text}${insertion}`
        return { ...seg, text: spaced }
      }
      return seg
    })

    triggerChange(next)
    setLinkPopoverOpen(false)
  }

  const handleRemoveLink = (link: ExtractedLink) => {
    const next = segments.map((seg) => {
      if (seg.id === link.segmentId && seg.type === 'text') {
        const updated = seg.text
          .replace(link.raw, '')
          .replace(/ {2,}/g, ' ')
          .replace(/ \n/g, '\n')
          .trim()
        return { ...seg, text: updated }
      }
      return seg
    })
    triggerChange(next)
  }

  const handleAddTask = (e: React.MouseEvent) => {
    e.stopPropagation()
    const targetId = activeTextId || segments.find((s) => s.type === 'text')?.id
    if (!targetId) {
      triggerChange([...segments, { id: nextSegmentId('text'), type: 'text', text: '- [ ] ' }])
      return
    }
    const next = segments.map((seg) => {
      if (seg.id === targetId && seg.type === 'text') {
        const prefix = seg.text && !seg.text.endsWith('\n') ? `${seg.text}\n` : seg.text
        return { ...seg, text: `${prefix}- [ ] ` }
      }
      return seg
    })
    triggerChange(next)
  }

  const handleToggleTask = (lineIndex: number, nextDone: boolean) => {
    if (onToggleTask) {
      onToggleTask(lineIndex, nextDone)
      return
    }
    const lines = body.split('\n')
    if (lineIndex < 0 || lineIndex >= lines.length) return
    const line = lines[lineIndex]
    const match = line.match(/^\s*(?:(?:[-*+]|\d+\.)\s+)?\[\s*([xXvV]?)\s*\]\s*(.*)$/)
    if (match) {
      lines[lineIndex] = `- [${nextDone ? 'x' : ' '}] ${match[2]}`
    } else {
      const content = line.replace(/^\s*(?:[-*+•–—]|\d+\.)\s*/, '')
      lines[lineIndex] = `- [${nextDone ? 'x' : ' '}] ${content}`
    }
    const newBody = lines.join('\n')
    onChange(newBody)
  }

  // Extract links from text segments only (ignores URLs inside code blocks)
  const allLinks = extractLinksFromSegments(segments)

  return (
    <div className={`dn-teams-editor ${compact ? 'is-compact' : ''}`}>
      <div className="dn-teams-editor-toolbar">
        <div className="dn-teams-toolbar-left">
          {currentViewMode === 'write' ? (
            <>
              <button
                type="button"
                className="dn-teams-toolbar-btn"
                onClick={handleAddCodeBlock}
                title="Add code block (Teams / Notion style)"
                aria-label="Add code block"
              >
                <span>&lt;/&gt; Code</span>
              </button>
              <button
                type="button"
                className="dn-teams-toolbar-btn"
                onClick={(e) => {
                  e.stopPropagation()
                  setEditingLink(null)
                  setLinkPopoverOpen((open) => !open)
                }}
                title="Add clickable link"
                aria-label="Add link"
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
                <span>Link</span>
              </button>
              {category === 'todo' && (
                <button
                  type="button"
                  className="dn-teams-toolbar-btn"
                  onClick={handleAddTask}
                  title="Add checklist item"
                  aria-label="Add task"
                >
                  <span>+ Task</span>
                </button>
              )}
            </>
          ) : (
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--dn-muted)' }}>Preview</span>
          )}
        </div>

        <div className="dn-teams-toolbar-right">
          <button
            type="button"
            className={`dn-teams-mode-btn ${currentViewMode === 'write' ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation()
              setViewMode('write')
            }}
            title="Write mode"
          >
            Write
          </button>
          <button
            type="button"
            className={`dn-teams-mode-btn ${currentViewMode === 'preview' ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation()
              setViewMode('preview')
            }}
            title="Preview formatted note & code snippets"
          >
            Preview
          </button>
        </div>

        {linkPopoverOpen && (
          <LinkPopover
            initialUrl={editingLink?.url ?? ''}
            initialTitle={editingLink?.hasCustomLabel ? editingLink.label : ''}
            onInsert={handleInsertLink}
            onCancel={() => {
              setEditingLink(null)
              setLinkPopoverOpen(false)
            }}
          />
        )}
      </div>

      {currentViewMode === 'preview' ? (
        <div
          className="dn-teams-preview-area"
          onClick={() => setViewMode('write')}
          title="Click note to edit"
        >
          <NoteContentView
            content={body}
            category={category}
            onToggleTask={handleToggleTask}
          />
        </div>
      ) : (
        <>
          <div className="dn-teams-editor-blocks">
            {segments.map((segment) => {
              if (segment.type === 'code') {
                return (
                  <CodeBlockWidget
                    key={segment.id}
                    segment={segment}
                    onUpdateCode={(code) => handleUpdateCode(segment.id, code)}
                    onUpdateLang={(lang) => handleUpdateLang(segment.id, lang)}
                    onRemove={() => handleRemoveCode(segment.id)}
                  />
                )
              }

              return (
                <div key={segment.id} className="dn-teams-text-seg-wrap">
                  <AutoGrowTextarea
                    className={compact ? 'dn-card-input dn-teams-textarea' : 'dn-body dn-teams-textarea'}
                    value={segment.text}
                    placeholder={segments.length === 1 ? placeholder : 'Write text (type / for commands)...'}
                    onChange={(val) => handleUpdateText(segment.id, val)}
                    onFocus={() => setActiveTextId(segment.id)}
                    onKeyDown={(e) => handleTextareaKeyDown(segment.id, e)}
                  />
                  {slashState?.segmentId === segment.id && matchingSlashCommands.length > 0 && (
                    <div className="dn-slash-menu" role="listbox" aria-label="Insert block">
                      {matchingSlashCommands.map((cmd, idx) => (
                        <button
                          key={cmd.id}
                          type="button"
                          role="option"
                          aria-selected={idx === slashIndex}
                          className={`dn-slash-item ${idx === slashIndex ? 'active' : ''}`}
                          onMouseDown={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            executeSlashCommand(cmd.id)
                          }}
                        >
                          <span className="dn-slash-cmd">{cmd.label}</span>
                          <span className="dn-slash-desc">{cmd.desc}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {allLinks.length > 0 && (
            <div className="dn-teams-link-chips">
              {allLinks.map((link, idx) => (
                <span key={`${link.segmentId}-${idx}`} className="dn-teams-link-chip-wrap">
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="dn-teams-link-chip"
                    title={`Open ${link.url}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                      <polyline points="15 3 21 3 21 9" />
                      <line x1="10" y1="14" x2="21" y2="3" />
                    </svg>
                    <span>{link.label}</span>
                  </a>
                  <button
                    type="button"
                    className="dn-teams-link-chip-action"
                    title="Edit link"
                    aria-label={`Edit link ${link.label}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      setEditingLink(link)
                      setLinkPopoverOpen(true)
                    }}
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    className="dn-teams-link-chip-action dn-teams-link-chip-remove"
                    title="Remove link"
                    aria-label={`Remove link ${link.label}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      handleRemoveLink(link)
                    }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
