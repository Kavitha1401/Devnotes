// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TeamsNoteEditor } from '../src/components/TeamsNoteEditor'
import { AnnotationCard } from '../src/components/AnnotationCard'
import type { Highlight } from '../src/storage/types'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
  setter?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('TeamsNoteEditor', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })
    container.remove()
  })

  it('adds a code block and ignores URLs inside code blocks for link chips', async () => {
    const onChange = vi.fn()
    const body = 'Check [Docs](https://example.com)\n\n```python\nurl = "https://ignored-in-code.test"\n```'

    await act(async () => {
      root.render(<TeamsNoteEditor body={body} onChange={onChange} initialViewMode="write" />)
    })

    const chips = container.querySelectorAll('.dn-teams-link-chip')
    expect(chips.length).toBe(1)
    expect(chips[0].textContent).toContain('Docs')

    const codeAreas = container.querySelectorAll('.dn-teams-code-textarea')
    expect(codeAreas.length).toBe(1)

    // Remove link via chip remove button
    const removeBtn = container.querySelector<HTMLButtonElement>('.dn-teams-link-chip-remove')
    expect(removeBtn).not.toBeNull()
    await act(async () => {
      removeBtn?.click()
    })

    expect(onChange).toHaveBeenCalled()
    const latest = onChange.mock.calls.at(-1)?.[0] as string
    expect(latest).not.toContain('https://example.com')
    expect(latest).toContain('https://ignored-in-code.test')
  })

  it('opens slash menu on / and inserts a checklist item for /todo', async () => {
    const onChange = vi.fn()

    await act(async () => {
      root.render(<TeamsNoteEditor body="" onChange={onChange} initialViewMode="write" />)
    })

    const textarea = container.querySelector<HTMLTextAreaElement>('textarea.dn-teams-textarea')
    expect(textarea).not.toBeNull()

    await act(async () => {
      if (textarea) setNativeValue(textarea, '/')
    })

    const slashMenu = container.querySelector('.dn-slash-menu')
    expect(slashMenu).not.toBeNull()

    const todoOption = Array.from(container.querySelectorAll<HTMLButtonElement>('.dn-slash-item')).find((btn) =>
      btn.textContent?.includes('/todo')
    )
    expect(todoOption).not.toBeUndefined()

    await act(async () => {
      todoOption?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    })

    expect(onChange.mock.calls.at(-1)?.[0]).toContain('- [ ] ')
  })
})

describe('AnnotationCard', () => {
  let container: HTMLDivElement
  let root: Root

  const baseItem: Highlight = {
    id: 'hl-1',
    noteId: 'note-1',
    text: 'sample anchor',
    prefix: '',
    suffix: '',
    color: 'transparent',
    shape: 'none',
    createdAt: 1,
  }

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })
    container.remove()
  })

  it('edits title inline and switches to preview when clicking outside', async () => {
    const onTitleChange = vi.fn()
    const onEditingChange = vi.fn()

    await act(async () => {
      root.render(
        <AnnotationCard
          item={baseItem}
          x={20}
          y={20}
          title=""
          body="Some body"
          editing={true}
          themeMode="light"
          onChange={vi.fn()}
          onTitleChange={onTitleChange}
          onEditingChange={onEditingChange}
          onToggleTask={vi.fn()}
          onOpen={vi.fn()}
          onRemove={vi.fn()}
        />
      )
    })

    const titleInput = container.querySelector<HTMLInputElement>('.dn-card-title-input')
    expect(titleInput).not.toBeNull()

    await act(async () => {
      if (titleInput) setNativeValue(titleInput, 'My Title')
    })
    expect(onTitleChange).toHaveBeenCalledWith('My Title')

    // Click outside the card on document
    await act(async () => {
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    })

    expect(onEditingChange).toHaveBeenCalledWith(false)
    expect(container.querySelector('.dn-card-title')?.textContent).toBe('My Title')
  })

  it('collapses, expands, and edits tags inline', async () => {
    const onTagsChange = vi.fn()

    await act(async () => {
      root.render(
        <AnnotationCard
          item={baseItem}
          x={20}
          y={20}
          title="Card Title"
          body="Body text"
          tags={['alpha']}
          editing={true}
          themeMode="light"
          onChange={vi.fn()}
          onTagsChange={onTagsChange}
          onEditingChange={vi.fn()}
          onToggleTask={vi.fn()}
          onOpen={vi.fn()}
          onRemove={vi.fn()}
        />
      )
    })

    // Add tag
    const tagInput = container.querySelector<HTMLInputElement>('.dn-card-tag-input')
    expect(tagInput).not.toBeNull()
    await act(async () => {
      if (tagInput) {
        setNativeValue(tagInput, 'beta')
        tagInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      }
    })
    expect(onTagsChange).toHaveBeenCalledWith(['alpha', 'beta'])

    // Collapse card
    const collapseBtn = container.querySelector<HTMLButtonElement>('.dn-card-collapse-btn')
    await act(async () => {
      collapseBtn?.click()
    })
    expect(container.querySelector('.dn-card-collapsed-preview')?.textContent).toContain('Card Title')

    // Expand card
    await act(async () => {
      container.querySelector<HTMLButtonElement>('.dn-card-collapse-btn')?.click()
    })
    expect(container.querySelector('.dn-card-collapsed-preview')).toBeNull()
  })
})
