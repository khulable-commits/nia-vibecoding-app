import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { formatJson, sortKeys } from '../../lib/json'
import type { ParseResult } from '../../lib/json'
import { colorLine, copyText, EditorIcon, LEFT_PAD, ROW_HEIGHT, TOP_PAD } from './editorView'
import './editor.css'
type FocusedRange = { start: number; end: number; key: number }
type Props = {
  side: 'A' | 'B'; text: string; onChange: (text: string) => void; parsed: ParseResult
  onSample: () => void; focusedRange?: FocusedRange; onNotice: (message: string) => void
  // One-based source lines. A changed value uses 'removed' in A and 'added' in B.
  lineHighlights?: Map<number, 'added' | 'removed'>
}
export default function EditorPanel({ side, text, onChange, parsed, onSample, focusedRange, onNotice, lineHighlights }: Props) {
  const id = useId()
  const title = side === 'A' ? '원본 JSON' : '비교 대상 JSON'
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const measureRef = useRef<HTMLSpanElement>(null)
  const lastJump = useRef<number | null>(null)
  const [indent, setIndent] = useState('2')
  const [view, setView] = useState({ x: 0, y: 0, width: 0, height: 270 })
  const [marked, setMarked] = useState<{ text: string; start: number; end: number } | null>(null)
  const raw = useMemo(() => text.replace(/\r\n?/g, '\n'), [text])
  const rows = useMemo(() => raw.split('\n'), [raw])
  const big = useMemo(() => text.length > 102400 || (text.length > 34133 && new TextEncoder().encode(text).length > 102400), [text])
  const empty = useMemo(() => !text.trim(), [text])
  const problem = empty || parsed.ok ? undefined : parsed.error
  const status = empty ? '빈 입력' : parsed.ok ? '유효한 JSON' : '잘못된 JSON'
  const gutter = 20 + Math.max(2, String(rows.length).length) * 8
  const start = Math.max(0, Math.floor((view.y - TOP_PAD) / ROW_HEIGHT))
  const end = Math.min(rows.length, start + Math.ceil(view.height / ROW_HEIGHT) + 2)
  const active = marked?.text === text ? marked : null
  function lineClass(line: number) {
    if (problem?.line === line) return 'is-error'
    if (active && line >= active.start + 1 && line <= active.end + 1) return 'is-marked'
    const highlight = lineHighlights?.get(line)
    return highlight ? `is-${highlight}` : ''
  }
  function syncView(el: HTMLTextAreaElement) {
    const next = { x: el.scrollLeft, y: el.scrollTop, width: el.clientWidth, height: el.clientHeight }
    setView(prev => prev.x === next.x && prev.y === next.y && prev.width === next.width && prev.height === next.height ? prev : next)
  }
  useLayoutEffect(() => {
    const el = inputRef.current
    if (!el) return
    syncView(el)
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => syncView(el))
      observer.observe(el)
      return () => observer.disconnect()
    }
    const resize = () => syncView(el)
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  useLayoutEffect(() => {
    if (!focusedRange) { lastJump.current = null; setMarked(null); return }
    const el = inputRef.current
    if (!el || !view.width || !el.clientWidth || lastJump.current === focusedRange.key) return
    const startOffset = text.slice(0, focusedRange.start).replace(/\r\n?/g, '\n').length
    const endOffset = text.slice(0, focusedRange.end).replace(/\r\n?/g, '\n').length
    const prefix = raw.slice(0, startOffset)
    const firstLine = prefix.split('\n').length - 1
    const lastLine = firstLine + raw.slice(startOffset, Math.max(startOffset, endOffset - 1)).split('\n').length - 1
    lastJump.current = focusedRange.key
    setMarked({ text, start: firstLine, end: lastLine })
    el.focus({ preventScroll: true })
    el.setSelectionRange(startOffset, endOffset)
    // Bring the panel into the page viewport, then reveal the exact source range in the editor.
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    const top = TOP_PAD + firstLine * ROW_HEIGHT
    if (top < el.scrollTop || top + ROW_HEIGHT > el.scrollTop + el.clientHeight) {
      el.scrollTop = top - (el.clientHeight - ROW_HEIGHT) / 2
    }
    const measure = measureRef.current
    if (measure) {
      const lineStart = prefix.lastIndexOf('\n') + 1
      measure.textContent = raw.slice(lineStart, startOffset)
      const x = LEFT_PAD + measure.getBoundingClientRect().width
      measure.textContent = firstLine === lastLine ? raw.slice(lineStart, endOffset) : raw.slice(lineStart, startOffset)
      const right = LEFT_PAD + measure.getBoundingClientRect().width
      if (x < el.scrollLeft + LEFT_PAD || right > el.scrollLeft + el.clientWidth - LEFT_PAD) {
        el.scrollLeft = Math.max(0, Math.min(x - LEFT_PAD, right + LEFT_PAD - el.clientWidth))
      }
      measure.textContent = ''
    }
    syncView(el)
  }, [focusedRange, raw, text, view.width])
  function transform(action: 'format' | 'compact' | 'sort') {
    if (!parsed.ok || parsed.value === undefined) return
    try {
      const spacing = action === 'compact' ? 0 : indent === 'tab' ? '\t' : indent === '4' ? 4 : 2
      onChange(formatJson(action === 'sort' ? sortKeys(parsed.value) : parsed.value, spacing))
    } catch { onNotice('JSON을 변환하지 못했어요. 입력을 확인해 주세요.') }
  }
  const visibleRows = useMemo(() => {
    let budget = 18000
    return rows.slice(start, end).map(line => {
      const cap = Math.min(budget, 6000, line.length)
      budget -= cap
      return colorLine(line, cap)
    })
  }, [rows, start, end])
  return <section className="jl-editor" aria-labelledby={`${id}-heading`}>
    <header className="jl-editor-head">
      <span className={`jl-editor-side jl-editor-side-${side.toLowerCase()}`} aria-hidden="true">{side}</span>
      <h2 id={`${id}-heading`}><span className="jl-editor-sr">{side} · </span>{title}</h2>
      <span className="jl-editor-file">{side === 'A' ? 'original.json' : 'modified.json'}</span>
      <span className={`jl-editor-state ${empty ? '' : parsed.ok ? 'is-valid' : 'is-invalid'}`} id={`${id}-state`}><i aria-hidden="true" />{status}</span>
    </header>
    <div className="jl-editor-tools" role="group" aria-label={`${side} JSON 편집 도구`}>
      <div className="jl-editor-format">
        <button type="button" onClick={() => transform('format')} disabled={!parsed.ok || empty}><EditorIcon name="format" />포매팅</button>
        <label title="들여쓰기">
          <select aria-label={`${side} 들여쓰기`} value={indent} onChange={event => setIndent(event.target.value)}>
            <option value="2">2칸</option><option value="4">4칸</option><option value="tab">탭</option>
          </select>
          <EditorIcon name="chevron" />
        </label>
      </div>
      <button type="button" onClick={() => transform('compact')} disabled={!parsed.ok || empty}><EditorIcon name="compress" />압축</button>
      <button type="button" onClick={() => transform('sort')} disabled={!parsed.ok || empty}><EditorIcon name="sort" />키 정렬</button>
      <span className="jl-editor-divider" aria-hidden="true" />
      <button type="button" disabled={!text} onClick={async () => onNotice(await copyText(text) ? 'JSON을 복사했어요.' : '복사하지 못했어요. 원문을 직접 선택해 복사해 주세요.')}><EditorIcon name="copy" />복사</button>
      <button type="button" disabled={!text} onClick={() => { setMarked(null); onChange('') }}><EditorIcon name="clear" />비우기</button>
      <button type="button" className="jl-editor-sample" aria-label={`${side} 샘플 불러오기`} onClick={onSample}>샘플<EditorIcon name="chevron" /></button>
    </div>
    <div className="jl-editor-code">
      <div className="jl-editor-gutter" aria-hidden="true" style={{ width: gutter }}>
        {visibleRows.map((_, index) => {
          const line = start + index + 1
          if (TOP_PAD + (line - 1) * ROW_HEIGHT - view.y >= view.height) return null
          return <div key={line} className={lineClass(line)} style={{ top: TOP_PAD + (line - 1) * ROW_HEIGHT - view.y }}>{line}</div>
        })}
      </div>
      <div className="jl-editor-input-area">
        <div className="jl-editor-render" aria-hidden="true" style={view.width ? { width: view.width, height: view.height } : undefined}>
          {visibleRows.map((content, index) => {
            const row = start + index
            return <div className={`jl-editor-row ${lineClass(row + 1)}`} key={row} style={{ top: TOP_PAD + row * ROW_HEIGHT - view.y }}>
              <pre className="jl-editor-mono" style={{ left: LEFT_PAD - view.x }}>{content}</pre>
            </div>
          })}
        </div>
        <span ref={measureRef} className="jl-editor-mono jl-editor-measure" aria-hidden="true" />
        <textarea ref={inputRef} className="jl-editor-mono" aria-label={`${side} ${title} 편집기`} aria-invalid={!!problem}
          aria-describedby={`${id}-state${problem ? ` ${id}-error` : ''}${big ? ` ${id}-size` : ''}`}
          spellCheck={false} autoCorrect="off" autoCapitalize="off" wrap="off" value={raw}
          onScroll={event => syncView(event.currentTarget)}
          onChange={event => { setMarked(null); onChange(event.currentTarget.value) }} />
        {!raw && <span className="jl-editor-placeholder jl-editor-mono" aria-hidden="true">JSON을 입력하세요</span>}
      </div>
    </div>
    <div className="jl-editor-alerts" aria-live="polite">
      {problem && <div className="jl-editor-error" id={`${id}-error`}>{problem.line}줄 {problem.column}열 · {problem.message}</div>}
      {big && <div className="jl-editor-warning" id={`${id}-size`}>100KB를 넘는 JSON입니다. 편집과 비교에 시간이 걸릴 수 있어요.</div>}
    </div>
    <footer className="jl-editor-status" aria-label="입력 통계">
      <span>{text.length.toLocaleString('ko-KR')}자</span><span>{rows.length.toLocaleString('ko-KR')}줄</span>
      <span>유형 <code>{!empty && parsed.ok ? parsed.type : '—'}</code></span>
      <span>키 {!empty && parsed.ok ? `${parsed.keyCount.toLocaleString('ko-KR')}개` : '—'}</span>
    </footer>
  </section>
}
