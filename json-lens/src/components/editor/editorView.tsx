import type { ReactNode } from 'react'

export const ROW_HEIGHT = 20
export const TOP_PAD = 12
export const LEFT_PAD = 14
const tokens = /"(?:\\[^\r\n]|[^"\\])*"?|\b(?:true|false|null)\b|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}\[\],:]/g

export function colorLine(line: string, limit: number): ReactNode[] {
  const input = line.slice(0, limit)
  const output: ReactNode[] = []
  let cursor = 0
  for (const match of input.matchAll(tokens)) {
    const index = match.index!
    const token = match[0]
    if (index > cursor) output.push(input.slice(cursor, index))
    cursor = index + token.length
    const first = token[0]
    const type = first === '"' ? (/^\s*:/.test(input.slice(cursor)) ? 'key' : 'string')
      : first === 't' || first === 'f' || first === 'n' ? 'literal'
      : first === '-' || (first >= '0' && first <= '9') ? 'number' : 'punct'
    output.push(<span key={index} className={`jl-editor-token-${type}`}>{token}</span>)
  }
  if (cursor < line.length) output.push(line.slice(cursor))
  return output
}

export type EditorIconName = 'format' | 'compress' | 'sort' | 'copy' | 'clear' | 'chevron'
export function EditorIcon({ name }: { name: EditorIconName }) {
  const paths: Record<EditorIconName, string> = {
    format: 'M3 4h10M6 8h7M3 12h10', compress: 'M3 3h10M5 7h6M5 11h6M3 14h10',
    sort: 'M3 4h6M3 8h4M3 12h2M11 5v7m-2-2 2 2 2-2',
    copy: 'M6 5h7v9H6zM10 2H3v9', clear: 'M3 4h10M6 4V2h4v2M4 4l1 10h6l1-10M7 7v4m2-4v4',
    chevron: 'm4.5 6.5 3.5 3 3.5-3',
  }
  return <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}

export async function copyText(text: string) {
  try {
    if (navigator.clipboard) { await navigator.clipboard.writeText(text); return true }
  } catch { /* Try the local clipboard fallback. */ }
  const previousFocus = document.activeElement as HTMLElement | null
  const field = document.createElement('textarea')
  field.value = text
  field.readOnly = true
  field.style.cssText = 'position:fixed;opacity:0;pointer-events:none;inset:0 auto auto 0;width:1px;height:1px'
  document.body.append(field)
  try {
    field.select()
    return document.execCommand('copy')
  } catch { return false }
  finally { field.remove(); previousFocus?.focus({ preventScroll: true }) }
}
