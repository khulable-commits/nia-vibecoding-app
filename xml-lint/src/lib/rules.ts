export type Severity = 'ERROR' | 'WARN' | 'INFO'
export type Issue = { severity: Severity; ruleId: string; category: string; line: number; column: number; message: string; suggestion: string; snippet: string }
export type LintResult = { issues: Issue[]; lineCount: number; elementCount: number; processingMs: number }
export const rules = [['XML-SYNTAX','문법','XML 문법 검사'],['DUP-TAG','중복','같은 부모 중복 태그'],['DUP-KEY','중복','중복 name/key 속성'],['ATTR-UNKNOWN','속성','허용되지 않은 속성'],['ATTR-EMPTY','속성','빈 속성 값'],['ATTR-CASE','속성','대소문자 혼용'],['ATTR-DEPRECATED','속성','deprecated 속성'],['FORMAT-BLANK','포맷','과도한 빈 줄']] as const
const allowed = new Set(['name','key','value','type','enabled','version','id','path','class','description','timeout','host','port','mode'])
const position = (source: string, token: string) => { const index = Math.max(0, source.indexOf(token)); const before = source.slice(0, index); return { line: before.split('\n').length, column: index - before.lastIndexOf('\n') } }
const report = (issues: Issue[], enabled: Set<string>, source: string, severity: Severity, ruleId: string, category: string, token: string, message: string, suggestion: string) => { if (!enabled.has(ruleId)) return; const p = position(source, token); issues.push({ severity, ruleId, category, line: p.line, column: p.column, message, suggestion, snippet: source.split('\n')[p.line - 1]?.trim() || token }) }

export function lintXml(source: string, enabled: Set<string>): LintResult {
  const started = typeof performance !== 'undefined' ? performance.now() : Date.now()
  const issues: Issue[] = []
  const finish = (elementCount: number) => ({ issues, lineCount: source ? source.split('\n').length : 0, elementCount, processingMs: Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - started) })
  if (!source.trim()) return finish(0)
  try {
    const doc = new DOMParser().parseFromString(source, 'application/xml')
    if (doc.querySelector('parsererror')) { report(issues, enabled, source, 'ERROR', 'XML-SYNTAX', '문법', '<', 'XML 문법 오류가 발견되었습니다.', '닫는 태그, 따옴표, 루트 요소를 확인하세요.'); return finish(0) }
    const elements = Array.from(doc.getElementsByTagName('*'))
    elements.forEach((element) => {
      const parent = element.parentElement
      if (parent) {
        const siblings = Array.from(parent.children)
        if (siblings.filter((item) => item.tagName === element.tagName).indexOf(element) > 0) report(issues, enabled, source, 'ERROR', 'DUP-TAG', '중복', `<${element.tagName}`, `같은 부모 아래 <${element.tagName}> 태그가 반복됩니다.`, '태그 이름이나 구조를 구분하세요.')
        const value = element.getAttribute('name') || element.getAttribute('key')
        if (value && siblings.filter((item) => (item.getAttribute('name') || item.getAttribute('key')) === value).indexOf(element) > 0) report(issues, enabled, source, 'ERROR', 'DUP-KEY', '중복', `<${element.tagName}`, `'${value}' 키 값이 중복됩니다.`, '같은 부모 안에서 고유한 값을 사용하세요.')
      }
      Array.from(element.attributes).forEach((attribute) => {
        const token = `${attribute.name}=`
        if (!allowed.has(attribute.name) && !['deprecated','legacy'].includes(attribute.name)) report(issues, enabled, source, 'WARN', 'ATTR-UNKNOWN', '속성', token, `'${attribute.name}' 속성은 화이트리스트에 없습니다.`, '허용 속성인지 확인하세요.')
        if (!attribute.value.trim()) report(issues, enabled, source, 'WARN', 'ATTR-EMPTY', '속성', token, `'${attribute.name}' 속성 값이 비어 있습니다.`, '값을 입력하거나 속성을 제거하세요.')
        if (/[A-Z]/.test(attribute.name) && /[a-z]/.test(attribute.name)) report(issues, enabled, source, 'WARN', 'ATTR-CASE', '속성', token, `'${attribute.name}' 속성은 대소문자가 혼용되었습니다.`, '팀 규칙에 맞춰 통일하세요.')
        if (['deprecated','legacy'].includes(attribute.name)) report(issues, enabled, source, 'WARN', 'ATTR-DEPRECATED', '속성', token, `'${attribute.name}' 속성은 권장되지 않습니다.`, '현재 속성으로 교체하세요.')
      })
    })
    if (/\n\s*\n\s*\n/.test(source)) report(issues, enabled, source, 'INFO', 'FORMAT-BLANK', '포맷', '\n\n\n', '연속된 빈 줄이 있습니다.', '자동 포맷으로 정리하세요.')
    return finish(elements.length)
  } catch { report(issues, enabled, source, 'ERROR', 'XML-SYNTAX', '문법', '<', 'XML을 해석하는 중 오류가 발생했습니다.', '입력 내용을 확인한 뒤 다시 검사하세요.'); return finish(0) }
}

export function formatXml(source: string, unit: string, sortAttributes: boolean) {
  if (!source.trim()) return ''
  try {
    const doc = new DOMParser().parseFromString(source, 'application/xml')
    if (doc.querySelector('parsererror')) return source
    const render = (node: Node, depth: number): string => {
      const pad = unit.repeat(depth)
      if (node.nodeType === Node.COMMENT_NODE) return `${pad}<!--${node.nodeValue || ''}-->`
      if (node.nodeType !== Node.ELEMENT_NODE) return ''
      const element = node as Element
      const attributes = Array.from(element.attributes).sort((a, b) => sortAttributes ? a.name.localeCompare(b.name) : 0).map((a) => ` ${a.name}="${a.value}"`).join('')
      const children = Array.from(element.childNodes).filter((item) => item.nodeType === 1 || item.nodeType === 8 || (item.nodeType === 3 && item.nodeValue?.trim()))
      if (!children.length) return `${pad}<${element.tagName}${attributes} />`
      if (children.every((item) => item.nodeType === 3)) return `${pad}<${element.tagName}${attributes}>${children.map((item) => item.nodeValue?.trim()).join('')}</${element.tagName}>`
      return `${pad}<${element.tagName}${attributes}>\n${children.map((item) => render(item, depth + 1)).filter(Boolean).join('\n')}\n${pad}</${element.tagName}>`
    }
    return Array.from(doc.childNodes).map((item) => item.nodeType === 1 ? render(item, 0) : '').filter(Boolean).join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
  } catch { return source }
}
