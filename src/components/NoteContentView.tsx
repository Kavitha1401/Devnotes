import { useState } from 'react'
import type { NoteCategory } from '../storage/types'

const TASK_REGEX = /^\s*(?:(?:[-*+]|\d+\.)\s+)?\[\s*([xXvV]?)\s*\]\s*(.*)$/
const INLINE_TOKEN_REGEX = /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<)\]]+|\*\*[^*]+\*\*|`[^`]+`)/g
const MD_LINK_REGEX = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/

function renderInline(text: string) {
  const cleanedText = text.replace(/\[(?:Link text|Link title|)\]\(https?:\/\/\)/gi, '')
  const parts = cleanedText.split(INLINE_TOKEN_REGEX)
  return parts.map((part, index) => {
    if (!part) return null

    const mdLink = part.match(MD_LINK_REGEX)
    if (mdLink) {
      return (
        <a
          key={index}
          href={mdLink[2]}
          target="_blank"
          rel="noreferrer noopener"
          className="dn-note-link"
          onClick={(e) => e.stopPropagation()}
          title={`Open ${mdLink[2]}`}
        >
          {mdLink[1]}
        </a>
      )
    }

    if (/^https?:\/\//i.test(part)) {
      return (
        <a
          key={index}
          href={part}
          target="_blank"
          rel="noreferrer noopener"
          className="dn-note-link"
          onClick={(e) => e.stopPropagation()}
          title={`Open ${part}`}
        >
          {part}
        </a>
      )
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <b key={index}>{part.slice(2, -2)}</b>
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={index} className="dn-inline-code">{part.slice(1, -1)}</code>
    }
    return part
  })
}

const CODE_TOKEN_REGEX = /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b(?:const|let|var|function|return|if|else|elif|for|while|break|continue|class|def|import|from|export|default|async|await|try|catch|except|finally|throw|raise|new|this|self|true|false|null|None|True|False|undefined|interface|type|enum|public|private|static|void|int|str|bool|float|in|not|and|or|is|as|with|yield|switch|case|match|struct|impl|fn|pub|mut)\b)/g

function highlightCode(code: string) {
  const parts = code.split(CODE_TOKEN_REGEX)
  return parts.map((part, idx) => {
    if (!part) return null
    if (part.startsWith('//') || part.startsWith('#') || part.startsWith('/*')) {
      return <span key={idx} className="dn-tok-comment">{part}</span>
    }
    if (part.startsWith('"') || part.startsWith("'") || part.startsWith('`')) {
      return <span key={idx} className="dn-tok-string">{part}</span>
    }
    if (/^\d+(?:\.\d+)?$/.test(part)) {
      return <span key={idx} className="dn-tok-number">{part}</span>
    }
    if (/^[a-zA-Z_]+$/.test(part)) {
      return <span key={idx} className="dn-tok-keyword">{part}</span>
    }
    return part
  })
}

function CodeSnippetBlock({ code, lang }: { code: string; lang?: string }) {
  const [copied, setCopied] = useState(false)
  const [wrapped, setWrapped] = useState(false)
  const cleanedCode = code.replace(/^\s*\/\/\s*(?:Write or paste code snippet here|Code snippet)\s*\n?/im, '')

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation()
    void navigator.clipboard.writeText(cleanedCode).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="dn-code-container">
      <div className="dn-code-header">
        <span className="dn-code-lang">{lang || 'code'}</span>
        <div className="dn-code-header-actions">
          <button
            type="button"
            className={`dn-code-copy-btn ${wrapped ? 'is-active' : ''}`}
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
            className={`dn-code-copy-btn ${copied ? 'copied' : ''}`}
            onClick={handleCopy}
            title="Copy code to clipboard"
            aria-label="Copy code to clipboard"
          >
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </div>
      <pre className={`dn-code-block ${wrapped ? 'is-wrapped' : ''}`}><code>{highlightCode(cleanedCode)}</code></pre>
    </div>
  )
}

export type ParsedBlock =
  | { type: 'code'; lang: string; code: string }
  | { type: 'task'; done: boolean; text: string; lineIndex: number }
  | { type: 'paragraph'; text: string }

function parseNoteBlocks(content: string, isTodoCategory = false): ParsedBlock[] {
  const lines = content.split('\n')
  const blocks: ParsedBlock[] = []
  let inCode = false
  let codeLang = ''
  let codeLines: string[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const codeFenceMatch = line.match(/^\s*```([\w+#.-]*)/)

    if (inCode) {
      if (line.trim().startsWith('```')) {
        blocks.push({
          type: 'code',
          lang: codeLang,
          code: codeLines.join('\n'),
        })
        inCode = false
        codeLang = ''
        codeLines = []
      } else {
        codeLines.push(line)
      }
      continue
    }

    if (codeFenceMatch) {
      inCode = true
      codeLang = codeFenceMatch[1] || ''
      codeLines = []
      continue
    }

    const taskMatch = line.match(TASK_REGEX)
    if (taskMatch || (isTodoCategory && line.trim())) {
      blocks.push({
        type: 'task',
        done: taskMatch ? Boolean(taskMatch[1]) : false,
        text: taskMatch ? taskMatch[2] : line.replace(/^\s*(?:[-*+•–—]|\d+\.)\s*/, ''),
        lineIndex: i,
      })
    } else if (line.trim()) {
      blocks.push({
        type: 'paragraph',
        text: line,
      })
    }
  }

  if (inCode && codeLines.length > 0) {
    blocks.push({
      type: 'code',
      lang: codeLang,
      code: codeLines.join('\n'),
    })
  }

  return blocks
}

export function NoteContentView({
  content,
  category,
  onToggleTask,
}: {
  content: string
  category?: NoteCategory
  onToggleTask?: (lineIndex: number, done: boolean) => void
}) {
  const isTodoContent = /(?:^|\n)\s*(?:(?:[-*+]|\d+\.)\s+)?\[\s*[xXvV]?\s*\]/.test(content)
  const isTodoCategory = category === 'todo' || isTodoContent
  const blocks = parseNoteBlocks(content, isTodoCategory)

  if (!content.trim()) {
    return <div className="dn-empty-note-preview">Empty note · click to write or add a code snippet</div>
  }

  return (
    <div className="dn-note-content-view">
      {blocks.map((block, index) => {
        if (block.type === 'code') {
          return <CodeSnippetBlock key={index} code={block.code} lang={block.lang} />
        }

        if (block.type === 'task') {
          return (
            <div
              key={index}
              className={`dn-card-task ${block.done ? 'is-done' : ''}`}
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className={`dn-card-task-check ${block.done ? 'is-checked' : ''}`}
                title={block.done ? 'Mark as incomplete' : 'Mark as complete'}
                aria-label={block.done ? 'Mark as incomplete' : 'Mark as complete'}
                onClick={() => onToggleTask?.(block.lineIndex, !block.done)}
              >
                {block.done ? (
                  <svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3.5 8.5 6.5 11.5 12.5 4.5" />
                  </svg>
                ) : null}
              </button>
              <span
                className={`dn-card-task-text ${block.done ? 'done' : ''}`}
                onClick={() => onToggleTask?.(block.lineIndex, !block.done)}
              >
                {renderInline(block.text || 'Empty task')}
              </span>
            </div>
          )
        }

        return (
          <p key={index} className="dn-note-paragraph">
            {renderInline(block.text)}
          </p>
        )
      })}
    </div>
  )
}
