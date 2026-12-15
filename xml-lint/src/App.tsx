import React, { useEffect, useMemo, useRef, useState } from 'react'
import { api } from './lib/api'
import { formatXml, lintXml, rules, type Issue } from './lib/rules'
type Sample = { name: string; source: string }
const samples: Sample[] = [
  { name: '정상 설정', source: '<service name="gateway" enabled="true">\n  <!-- 사내 서비스 연결 설정 -->\n  <endpoint host="internal.example" port="443" timeout="3000" />\n  <feature name="audit" enabled="true" />\n</service>\n' },
  { name: '중복 키', source: '<config>\n  <feature name="audit" enabled="true" />\n  <feature name="audit" enabled="false" />\n  <endpoint host="internal.example" port="443" />\n  <endpoint host="internal.example" port="8443" />\n</config>\n' },
  { name: '깨진 XML', source: '<config>\n  <service name="gateway">\n    <endpoint host="internal.example" port="443">\n  </service>\n</config>\n' },
]
function severityClass(severity: Issue['severity']) { return severity === 'ERROR' ? 'error' : severity === 'WARN' ? 'warn' : 'info' }
export default function App() {
  const [source, setSource] = useState(samples[0].source)
  const [formatted, setFormatted] = useState('')
  const [enabled, setEnabled] = useState<Set<string>>(() => new Set(rules.map(([id]) => id)))
  const [tab, setTab] = useState('전체')
  const [view, setView] = useState<'result' | 'diff'>('result')
  const [notice, setNotice] = useState('입력 즉시 검사합니다.')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const result = useMemo(() => lintXml(source, enabled), [source, enabled])
  const errors = result.issues.filter((item) => item.severity === 'ERROR').length
  const warnings = result.issues.filter((item) => item.severity === 'WARN').length
  const visibleIssues = result.issues.filter((item) => tab === '전체' || item.category === tab)
  const saveHistory = async () => {
    if (!source.trim()) return
    const payload = { source_xml: source, summary_json: JSON.stringify({ errors, warnings, lineCount: result.lineCount }) }
    try { await api('history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }) }
    catch { try { localStorage.setItem('xml-lint-last', JSON.stringify(payload)) } catch { /* 화면 동작 우선 */ } }
  }
  const inspect = () => { setNotice(errors ? `문제 ${errors}건을 확인했습니다.` : 'PASS — 규칙 위반이 없습니다.'); void saveHistory() }
  const applyFormat = () => { const output = formatXml(source, '  ', true); setFormatted(output); setNotice(output === source ? '이미 정리된 XML입니다.' : '포맷 결과를 만들었습니다.') }
  const copyResult = async () => { try { await navigator.clipboard.writeText(formatted || source); setNotice('결과를 복사했습니다.') } catch { setNotice('복사할 수 없습니다. 직접 선택해 복사해 주세요.') } }
  const focusIssue = (issue: Issue) => { const area = inputRef.current; if (!area) return; const lines = source.split('\n'); const start = lines.slice(0, Math.max(0, issue.line - 1)).join('\n').length + (issue.line > 1 ? 1 : 0); const end = start + (lines[issue.line - 1]?.length ?? 0); area.focus(); area.setSelectionRange(start, end); area.scrollTop = Math.max(0, (issue.line - 3) * 20); setNotice(`${issue.line}행을 선택했습니다.`) }
  const upload = (file?: File) => { if (!file) return; const reader = new FileReader(); reader.onload = () => setSource(String(reader.result || '')); reader.onerror = () => setNotice('파일을 읽지 못했습니다.'); reader.readAsText(file) }
  useEffect(() => { const key = (event: KeyboardEvent) => { if (event.ctrlKey && event.key === 'Enter') { event.preventDefault(); inspect() } if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'f') { event.preventDefault(); applyFormat() } if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'c') { event.preventDefault(); void copyResult() } }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key) })
  return <main className="app">
    <header><div><small>&gt; INTERNAL DEVELOPER TOOL</small><pre>XML·LINT</pre></div><div className={errors ? 'error' : 'success'}>[ {errors ? 'PROBLEMS' : 'PASS'} ]</div></header>
    <section className="summary tabular" aria-label="검사 요약"><span>LINES {result.lineCount}</span><span>ELEMENTS {result.elementCount}</span><span className="error">ERROR {errors}</span><span className="warn">WARN {warnings}</span><span>TIME {result.processingMs}ms</span></section>
    <section className="tools" aria-label="도구 모음"><div>{samples.map((sample) => <button key={sample.name} onClick={() => { setSource(sample.source); setFormatted(''); setNotice(`${sample.name} 샘플을 불러왔습니다.`) }} aria-label={`${sample.name} 샘플 불러오기`}>[ {sample.name} ]</button>)}</div><div><label aria-label="XML 파일 열기">[ 파일 열기 ]<input type="file" accept=".xml,text/xml,application/xml" onChange={(e) => upload(e.target.files?.[0])} /></label><button onClick={() => { setSource(''); setFormatted(''); setNotice('입력을 지웠습니다.') }} aria-label="전체 지우기">[ 지우기 ]</button><button onClick={inspect} aria-label="XML 검사">[ 검사 ]</button><button onClick={applyFormat} aria-label="XML 포맷">[ 포맷 ]</button></div></section>
    <div className="panes"><section className="panel"><div className="bar"><strong>&gt; INPUT.XML</strong><span>{notice}</span></div><div className="editor"><ol aria-hidden="true">{Array.from({ length: Math.max(1, source.split('\n').length) }, (_, i) => <li key={i}>{i + 1}</li>)}</ol><textarea ref={inputRef} value={source} onChange={(e) => setSource(e.target.value)} aria-label="XML 입력 에디터" spellCheck={false} placeholder="XML 설정을 붙여 넣으세요." /></div></section>
      <section className="panel"><div className="tabs"><div><button className={view === 'result' ? 'selected' : ''} onClick={() => setView('result')} aria-label="포맷 결과 보기">결과</button><button className={view === 'diff' ? 'selected' : ''} onClick={() => setView('diff')} aria-label="변경 비교 보기">DIFF</button></div><button onClick={copyResult} aria-label="결과 복사">[ 복사 ]</button></div>{view === 'result' ? <div className="view">{!source.trim() ? <p>입력된 XML이 없습니다.</p> : <><section aria-label="린트 검사 결과">{errors === 0 ? <div className="pass">LINT PASS<small>규칙 위반이 없습니다.</small></div> : <ul className="issues">{visibleIssues.length ? visibleIssues.map((issue, index) => <li key={`${issue.ruleId}-${index}`}><button onClick={() => focusIssue(issue)} aria-label={`${issue.line}행 ${issue.message}로 이동`}><strong className={severityClass(issue.severity)}>{issue.severity} · {issue.ruleId} · {issue.line}:{issue.column}</strong><em>{issue.message}</em><code>{issue.snippet}</code><small>수정: {issue.suggestion}</small></button></li>) : <p>선택한 분류의 경고가 없습니다.</p>}</ul>}</section><section className="output" aria-label="포맷된 XML 결과"><strong>&gt; FORMATTED.XML</strong><pre>{formatted || formatXml(source, '  ', true)}</pre></section></>}</div> : <div className="view"><div className="diff"><pre>{source || '(원본 없음)'}</pre><pre className="add">{formatted || formatXml(source, '  ', true) || '(결과 없음)'}</pre></div></div>}</section></div>
    <section className="panel status"><div className="bar"><strong>&gt; RULES</strong><span>Ctrl+Enter 검사 · Ctrl+Shift+F 포맷 · Ctrl+Shift+C 복사</span></div><div className="tabs">{['전체','문법','중복','속성','포맷'].map((name) => <button className={tab === name ? 'selected' : ''} onClick={() => setTab(name)} key={name} aria-label={`${name} 규칙 보기`}>{name}</button>)}</div>{rules.map(([id, category, label]) => <div className="rule" key={id}><input type="checkbox" checked={enabled.has(id)} onChange={() => setEnabled((current) => { const next = new Set(current); next.has(id) ? next.delete(id) : next.add(id); return next })} aria-label={`${label} 사용 여부`} /><code>{id}</code><span>{category} · {label}</span></div>)}</section>
  </main>
}
