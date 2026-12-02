import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Collection, Highlight, NoteCategory } from '../storage/types'
import { TeamsNoteEditor } from './TeamsNoteEditor'

const CATEGORY_CONFIG: Record<NoteCategory, { label: string; color: string }> = {
  general: { label: 'Note', color: '#64748b' },
  todo: { label: 'To-do', color: '#10b981' },
  idea: { label: 'Idea', color: '#f59e0b' },
  remember: { label: 'Remember', color: '#6366f1' },
  question: { label: 'Question', color: '#ec4899' },
}

export function AnnotationCard({
  item,
  x,
  y,
  width,
  height,
  title,
  body,
  category = 'general',
  pinned = false,
  favorite = false,
  tags = [],
  collections = [],
  collectionIds = [],
  editing,
  onChange,
  onTitleChange,
  onCategoryChange,
  onTogglePin,
  onToggleFavorite,
  onTagsChange,
  onCollectionIdsChange,
  onHoverChange,
  onEditingChange,
  onToggleTask,
  onOpen,
  onRemove,
  onMove,
  onResize,
  themeMode,
}: {
  item: Highlight
  x: number
  y: number
  width?: number
  height?: number
  title?: string
  body: string
  category?: NoteCategory
  pinned?: boolean
  favorite?: boolean
  tags?: string[]
  collections?: Collection[]
  collectionIds?: string[]
  editing: boolean
  onChange: (text: string) => void
  onTitleChange?: (title: string) => void
  onCategoryChange?: (category: NoteCategory) => void
  onTogglePin?: () => void
  onToggleFavorite?: () => void
  onTagsChange?: (tags: string[]) => void
  onCollectionIdsChange?: (collectionIds: string[]) => void
  onHoverChange?: (hovering: boolean) => void
  onEditingChange: (editing: boolean) => void
  onToggleTask: (taskIndex: number, done: boolean) => void
  onOpen: () => void
  onRemove: () => void
  onMove?: (pageX: number, pageY: number) => void
  onResize?: (width: number, height: number) => void
  themeMode: 'light' | 'dark' | 'sepia'
}) {
  const cardRef = useRef<HTMLElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const dragOffset = useRef<{ x: number; y: number } | null>(null)
  const isDragging = useRef(false)
  const [overrideCategory, setOverrideCategory] = useState<NoteCategory | null>(null)
  const [prevCategory, setPrevCategory] = useState(category)
  const [catMenuOpen, setCatMenuOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [tagDraft, setTagDraft] = useState('')
  const catMenuRef = useRef<HTMLDivElement>(null)

  const [localTitle, setLocalTitle] = useState(title ?? '')
  const [prevTitle, setPrevTitle] = useState(title ?? '')

  if ((title ?? '') !== prevTitle) {
    setPrevTitle(title ?? '')
    setLocalTitle(title ?? '')
  }

  const [viewMode, setViewMode] = useState<'write' | 'preview'>(() => {
    if (editing) return 'write'
    return (body.trim().length > 0 || (title && title.trim().length > 0)) ? 'preview' : 'write'
  })

  const prevEditingRef = useRef(editing)
  useEffect(() => {
    if (editing && !prevEditingRef.current) {
      setViewMode('write')
      setCollapsed(false)
    }
    prevEditingRef.current = editing
  }, [editing])

  const commitPendingTag = () => {
    const clean = tagDraft.replace(/^#+/, '').trim()
    if (clean && onTagsChange && !tags.includes(clean)) {
      onTagsChange([...tags, clean])
    }
    if (tagDraft) setTagDraft('')
  }

  useEffect(() => {
    if (viewMode !== 'write') return

    const finishEditing = () => {
      const cleanTag = tagDraft.replace(/^#+/, '').trim()
      if (cleanTag && onTagsChange && !tags.includes(cleanTag)) {
        onTagsChange([...tags, cleanTag])
        setTagDraft('')
      }
      const hasContent = body.trim().length > 0 || localTitle.trim().length > 0 || Boolean(cleanTag) || tags.length > 0 || collectionIds.length > 0
      if (hasContent) {
        setViewMode('preview')
        onEditingChange(false)
      } else {
        onRemove()
      }
    }

    const handleRootPointerDown = (e: Event) => {
      const target = (e as PointerEvent).composedPath?.()[0] as Node | null ?? (e as Event).target as Node | null
      if (cardRef.current && !cardRef.current.contains(target)) {
        finishEditing()
      }
    }

    const handleDocPointerDown = (e: Event) => {
      // Clicks inside our shadow DOM retarget to #devnotes-root; handleRootPointerDown handles those.
      if (e.target instanceof Element && e.target.id === 'devnotes-root') return
      finishEditing()
    }

    const root = cardRef.current?.getRootNode() ?? document
    root.addEventListener('pointerdown', handleRootPointerDown)
    if (root !== document) {
      document.addEventListener('pointerdown', handleDocPointerDown)
    }
    return () => {
      root.removeEventListener('pointerdown', handleRootPointerDown)
      if (root !== document) {
        document.removeEventListener('pointerdown', handleDocPointerDown)
      }
    }
  }, [viewMode, body, localTitle, tagDraft, tags, collectionIds, onTagsChange, onEditingChange, onRemove])

  if (category !== prevCategory) {
    setPrevCategory(category)
    setOverrideCategory(null)
  }

  const currentCategory = overrideCategory ?? category ?? 'general'
  const config = CATEGORY_CONFIG[currentCategory]

  const lastDimensionsRef = useRef<{ w: number; h: number }>({ w: width ?? 0, h: height ?? 0 })

  useEffect(() => {
    lastDimensionsRef.current = { w: width ?? 0, h: height ?? 0 }
  }, [width, height])

  useEffect(() => {
    if (!catMenuOpen) return
    const handleClickOutside = (e: Event) => {
      const target = (e as PointerEvent).composedPath?.()[0] as Node | null ?? (e as Event).target as Node | null
      if (catMenuRef.current && !catMenuRef.current.contains(target)) {
        setCatMenuOpen(false)
      }
    }
    const root = catMenuRef.current?.getRootNode() ?? document
    root.addEventListener('pointerdown', handleClickOutside)
    return () => root.removeEventListener('pointerdown', handleClickOutside)
  }, [catMenuOpen])

  useEffect(() => {
    const el = cardRef.current
    if (!el || !onResize || collapsed || typeof ResizeObserver === 'undefined') return

    let debounceTimer: ReturnType<typeof setTimeout> | undefined

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const box = entry.borderBoxSize?.[0]
        const w = Math.round(box ? box.inlineSize : el.offsetWidth)
        const h = Math.round(box ? box.blockSize : el.offsetHeight)

        if (w <= 0 || h <= 0) continue

        const prevW = lastDimensionsRef.current.w
        const prevH = lastDimensionsRef.current.h

        if (prevW > 0 && Math.abs(w - prevW) <= 2 && (prevH === 0 || Math.abs(h - prevH) <= 2)) {
          continue
        }

        const hasInlineStyle = Boolean(el.style.width || el.style.height)
        if (!prevW && !prevH && !hasInlineStyle) {
          continue
        }

        if (debounceTimer) clearTimeout(debounceTimer)
        debounceTimer = setTimeout(() => {
          lastDimensionsRef.current = { w, h }
          onResize(w, h)
        }, 200)
      }
    })

    observer.observe(el)
    return () => {
      if (debounceTimer) clearTimeout(debounceTimer)
      observer.disconnect()
    }
  }, [onResize, collapsed])

  const style = {
    left: x,
    top: y,
    width: width ? `${width}px` : undefined,
    height: collapsed ? 'auto' : height ? `${height}px` : undefined,
    '--card-cat-color': config.color,
  } as CSSProperties

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (viewMode !== 'write') return
    if ((e.key === 'Enter' && (e.ctrlKey || e.metaKey)) || e.key === 'Escape') {
      // Let open popovers handle Escape first
      if (e.key === 'Escape' && cardRef.current?.querySelector('.dn-popover')) return
      e.preventDefault()
      e.stopPropagation()
      const hasContent = body.trim().length > 0 || localTitle.trim().length > 0
      if (hasContent) {
        setViewMode('preview')
        onEditingChange(false)
      } else if (e.key === 'Escape') {
        onRemove()
      }
    }
  }

  return (
    <section
      ref={cardRef}
      className={`dn-card ${catMenuOpen ? 'is-cat-menu-open' : ''} ${collapsed ? 'is-collapsed' : ''} ${themeMode === 'dark' ? 'dn-dark' : themeMode === 'sepia' ? 'dn-theme-sepia' : ''}`}
      style={style}
      aria-label="Note"
      onKeyDown={handleCardKeyDown}
      onMouseEnter={() => onHoverChange?.(true)}
      onMouseLeave={() => onHoverChange?.(false)}
    >
      <div
        className="dn-card-header"
        role="presentation"
        title="Drag to place anywhere"
        onPointerDown={(event) => {
          if ((event.target as HTMLElement).closest('button, input, textarea, select, .dn-cat-menu-dropdown')) return
          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
          dragOffset.current = { x: event.pageX - x, y: event.pageY - y }
          isDragging.current = true
        }}
        onPointerMove={(event) => {
          if (isDragging.current && dragOffset.current) {
            onMove?.(Math.max(8, event.pageX - dragOffset.current.x), Math.max(8, event.pageY - dragOffset.current.y))
          }
        }}
        onPointerUp={(event) => {
          if (isDragging.current) {
            try { event.currentTarget.releasePointerCapture(event.pointerId) } catch { /* ignore */ }
            dragOffset.current = null
            isDragging.current = false
          }
        }}
        onPointerCancel={(event) => {
          if (isDragging.current) {
            try { event.currentTarget.releasePointerCapture(event.pointerId) } catch { /* ignore */ }
            dragOffset.current = null
            isDragging.current = false
          }
        }}
      >
        <div className="dn-type-selector-wrap" ref={catMenuRef}>
          <button
            type="button"
            className={`dn-card-badge-btn dn-cat-${currentCategory}`}
            title="Change note type"
            aria-expanded={catMenuOpen}
            onClick={(event) => {
              event.stopPropagation()
              setCatMenuOpen((open) => !open)
            }}
          >
            <span className={`dn-card-badge-dot dn-cat-${currentCategory}`} style={{ backgroundColor: config.color }} />
            <span>{config.label}</span>
            <svg viewBox="0 0 16 16" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.7, transform: catMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}>
              <polyline points="4 6 8 10 12 6" />
            </svg>
          </button>
          {catMenuOpen && (
            <div
              className="dn-cat-menu-dropdown"
              style={{ zIndex: 2147483647 }}
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
            >
              {(['general', 'todo', 'idea', 'remember', 'question'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`dn-cat-menu-item dn-cat-${cat} ${currentCategory === cat ? 'active' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    setCatMenuOpen(false)
                    setOverrideCategory(cat)
                    onCategoryChange?.(cat)
                  }}
                >
                  <span className={`dn-cat-dot dn-cat-${cat}`} style={{ backgroundColor: CATEGORY_CONFIG[cat].color }} />
                  <span className="dn-menu-cat-name">{CATEGORY_CONFIG[cat].label}</span>
                  {currentCategory === cat ? (
                    <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke={CATEGORY_CONFIG[cat].color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="dn-menu-check">
                      <polyline points="3.5 8.5 6.5 11.5 12.5 4.5" />
                    </svg>
                  ) : null}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="dn-card-header-right">
          {onToggleFavorite && (
            <button
              type="button"
              className={`dn-card-fav-btn ${favorite ? 'is-favorite' : ''}`}
              title={favorite ? 'Remove from favorites' : 'Add to favorites'}
              aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
              onClick={(event) => {
                event.stopPropagation()
                onToggleFavorite()
              }}
            >
              <svg viewBox="0 0 24 24" width="11" height="11" fill={favorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </button>
          )}
          {onTogglePin && (
            <button
              type="button"
              className={`dn-card-pin-btn ${pinned ? 'is-pinned' : ''}`}
              title={pinned ? 'Unpin note' : 'Pin note'}
              aria-label={pinned ? 'Unpin note' : 'Pin note'}
              onClick={(event) => {
                event.stopPropagation()
                onTogglePin()
              }}
            >
              <svg viewBox="0 0 24 24" width="11" height="11" fill={pinned ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="17" x2="12" y2="22" />
                <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V5h1a1 1 0 0 0 0-2H8a1 1 0 0 0 0 2h1v5.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z" />
              </svg>
            </button>
          )}
          <button
            type="button"
            className="dn-card-collapse-btn"
            title={collapsed ? 'Expand note' : 'Collapse note'}
            aria-label={collapsed ? 'Expand note' : 'Collapse note'}
            onClick={(event) => {
              event.stopPropagation()
              setCollapsed((c) => !c)
            }}
          >
            {collapsed ? '+' : '−'}
          </button>
          <button
            type="button"
            className="dn-card-open-btn"
            title="Open note in side panel"
            aria-label="Open note in side panel"
            onClick={(event) => {
              event.stopPropagation()
              onOpen()
            }}
          >
            ↗
          </button>
          <button
            type="button"
            className="dn-card-delete-icon"
            title="Delete this note"
            aria-label="Delete this note"
            onClick={(event) => {
              event.stopPropagation()
              onRemove()
            }}
          >
            ✕
          </button>
        </div>
      </div>

      {collapsed ? (
        <div
          className="dn-card-collapsed-preview"
          onClick={() => setCollapsed(false)}
          title="Click to expand note"
        >
          {localTitle.trim() || body.trim().split('\n')[0] || 'Empty note'}
        </div>
      ) : (
        <div className="dn-card-scroll-body">
          {viewMode === 'write' ? (
            <div className="dn-card-title-wrap">
              <input
                ref={titleInputRef}
                className="dn-card-title-input"
                placeholder="Title (optional)"
                value={localTitle}
                onChange={(e) => {
                  setLocalTitle(e.target.value)
                  onTitleChange?.(e.target.value)
                }}
              />
            </div>
          ) : localTitle.trim() ? (
            <div
              className="dn-card-title"
              onClick={() => {
                setViewMode('write')
                onEditingChange(true)
                setTimeout(() => titleInputRef.current?.focus(), 50)
              }}
              title="Click to edit title"
            >
              {localTitle.trim()}
            </div>
          ) : null}

          <TeamsNoteEditor
            key={item.id}
            body={body}
            onChange={onChange}
            category={currentCategory}
            compact={true}
            viewMode={viewMode}
            onViewModeChange={(mode) => {
              setViewMode(mode)
              onEditingChange(mode === 'write')
            }}
            onToggleTask={(lineIdx, done) => onToggleTask(lineIdx, done)}
          />

          {(tags.length > 0 || (viewMode === 'write' && onTagsChange)) && (
            <div className="dn-card-tags">
              {tags.map((tag) => (
                <span key={tag} className="dn-card-tag-pill">
                  <span>#{tag}</span>
                  {viewMode === 'write' && onTagsChange && (
                    <button
                      type="button"
                      className="dn-card-tag-remove"
                      aria-label={`Remove tag ${tag}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        onTagsChange(tags.filter((t) => t !== tag))
                      }}
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
              {viewMode === 'write' && onTagsChange && (
                <input
                  type="text"
                  className="dn-card-tag-input"
                  placeholder="+ Add tag..."
                  aria-label="Add tag"
                  value={tagDraft}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onBlur={commitPendingTag}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault()
                      e.stopPropagation()
                      commitPendingTag()
                    }
                  }}
                />
              )}
            </div>
          )}

          {(collectionIds.length > 0 || (viewMode === 'write' && collections.length > 0 && onCollectionIdsChange)) && (
            <div className="dn-card-collections">
              {collectionIds.map((colId) => {
                const col = collections.find((c) => c.id === colId)
                if (!col) return null
                return (
                  <span key={col.id} className="dn-card-col-pill">
                    <span>{col.name}</span>
                    {viewMode === 'write' && onCollectionIdsChange && (
                      <button
                        type="button"
                        className="dn-card-tag-remove"
                        aria-label={`Remove from ${col.name}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          onCollectionIdsChange(collectionIds.filter((id) => id !== col.id))
                        }}
                      >
                        ×
                      </button>
                    )}
                  </span>
                )
              })}
              {viewMode === 'write' && collections.length > 0 && onCollectionIdsChange && collections.some((c) => !collectionIds.includes(c.id)) && (
                <select
                  className="dn-card-col-select"
                  aria-label="Add to collection"
                  value=""
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => {
                    const val = e.target.value
                    if (!val) return
                    onCollectionIdsChange([...new Set([...collectionIds, val])])
                  }}
                >
                  <option value="">+ Add to collection...</option>
                  {collections
                    .filter((c) => !collectionIds.includes(c.id))
                    .map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </select>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
