import { useId, useMemo, useState } from 'react'
import type { Change } from '../../lib/diff'
import { displayValue, kinds, makeTree, treeRows } from './diffView'
import type { TreeRow } from './diffView'
import './diff.css'
type Props = {
  changes: Change[]; stale: boolean; error: string; onCompare: () => void; onSample: () => void; isEmpty: boolean
}
type IconName = 'branch' | 'tree' | 'list' | 'chevron'
const pageSize = 120
const emptyCollapsed = new Set<string>()
function DiffIcon({ name }: { name: IconName }) {
  const paths: Record<IconName, string> = {
    branch: 'M6 7v10M6 14h5a5 5 0 0 0 5-5V7M6 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM16 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    tree: 'M4 4h5v5H4zM15 15h5v5h-5zM6.5 9v8.5H15',
    list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
    chevron: 'm9 6 6 6-6 6',
  }
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}
function Kind({ kind, count }: { kind: Change['kind']; count?: number }) {
  const info = kinds[kind]
  return <span className={`jl-diff-kind jl-diff-${kind}`}><span aria-hidden="true">{info.mark}</span>{info.label}{count !== undefined && <b>{count.toLocaleString('ko-KR')}</b>}</span>
}
function Values({ change }: { change: Change }) {
  const before = change.kind !== 'added' ? displayValue(change.before) : undefined
  const after = change.kind !== 'removed' ? displayValue(change.after) : undefined
  return <span className="jl-diff-values">
    {before !== undefined && <span className="jl-diff-value jl-diff-before" title={before}><span className="jl-diff-sr">이전 값: </span><code>{before}</code></span>}
    {change.kind === 'changed' && <span className="jl-diff-arrow" aria-hidden="true">→</span>}
    {after !== undefined && <span className="jl-diff-value jl-diff-after" title={after}><span className="jl-diff-sr">이후 값: </span><code>{after}</code></span>}
  </span>
}
function TreeLine({ row, isOpen, toggle }: { row: TreeRow; isOpen: boolean; toggle: () => void }) {
  const { node, label, depth, last, rails } = row
  const group = node.children.size > 0
  return <li className="jl-diff-row">
    <div className="jl-diff-body">
      <span className="jl-diff-indent" aria-hidden="true">
        {rails.map((rail, index) => <i key={index} className={rail ? 'jl-diff-rail' : ''} />)}
        {depth > 0 && <i className={`jl-diff-join ${last ? 'is-last' : ''}`} />}
      </span>
      <div className="jl-diff-content">
        {group
          ? <button type="button" className="jl-diff-group" aria-expanded={isOpen} aria-label={node.path} title={node.path} onClick={toggle}>
              <DiffIcon name="chevron" /><code>{label}</code>
            </button>
          : <code className="jl-diff-path" title={node.path}>{label}</code>}
        {node.change && <Values change={node.change} />}
      </div>
    </div>
    {node.change && <Kind kind={node.change.kind} />}
  </li>
}
export default function DiffResults({ changes, stale, error, onCompare, onSample, isEmpty }: Props) {
  const id = useId()
  const [mode, setMode] = useState<'tree' | 'list'>('tree')
  const root = useMemo(() => makeTree(changes), [changes])
  const [folds, setFolds] = useState<{ root: typeof root; paths: Set<string> } | null>(null)
  const [page, setPage] = useState<{ root: typeof root; mode: typeof mode; size: number } | null>(null)
  const collapsed = folds?.root === root ? folds.paths : emptyCollapsed
  const size = page?.root === root && page.mode === mode ? page.size : pageSize
  const totals = useMemo(() => {
    const counts = { added: 0, removed: 0, changed: 0 }
    for (const { kind } of changes) counts[kind]++
    return counts
  }, [changes])
  const rows = useMemo(() => mode === 'tree' ? treeRows(root, collapsed, size + 1) : [], [root, mode, collapsed, size])
  const more = mode === 'tree' ? rows.length > size : changes.length > size
  const showResults = !isEmpty && changes.length > 0
  function toggle(path: string) {
    setFolds(previous => {
      const paths = new Set(previous?.root === root ? previous.paths : emptyCollapsed)
      if (paths.has(path)) paths.delete(path)
      else paths.add(path)
      return { root, paths }
    })
  }
  return <section className="jl-diff" aria-labelledby={`${id}-heading`}>
    <div className="jl-diff-head">
      <div className="jl-diff-title">
        <span className="jl-diff-icon"><DiffIcon name="branch" /></span>
        <h2 id={`${id}-heading`}>Diff 비교 결과</h2>
      </div>
      <div className="jl-diff-summary" aria-label="차이 요약" aria-live="polite">
        <Kind kind="added" count={isEmpty ? 0 : totals.added} /><Kind kind="removed" count={isEmpty ? 0 : totals.removed} /><Kind kind="changed" count={isEmpty ? 0 : totals.changed} />
      </div>
      <div className="jl-diff-switch" role="group" aria-label="비교 결과 보기 방식">
        <button type="button" aria-pressed={mode === 'tree'} onClick={() => setMode('tree')}><DiffIcon name="tree" />트리</button>
        <button type="button" aria-pressed={mode === 'list'} onClick={() => setMode('list')}><DiffIcon name="list" />목록</button>
      </div>
    </div>
    <div className="jl-diff-card">
      <div className="jl-diff-columns" aria-hidden="true"><span>경로 / 변경 내용</span><span>유형</span></div>
      <div className="jl-diff-announcements" aria-live="polite">
        {!isEmpty && error && <p className="jl-diff-message jl-diff-error">{error}</p>}
        {!isEmpty && stale && <div className="jl-diff-message jl-diff-stale"><span>원문이 수정되었어요. 다시 비교해 결과를 갱신해 주세요.</span><button type="button" onClick={onCompare}>다시 비교</button></div>}
      </div>
      {showResults ? <>
        {mode === 'tree' ? <ul className="jl-diff-rows" role="list" aria-label="차이 경로 트리">
          {rows.slice(0, size).map(row => <TreeLine key={row.node.path} row={row} isOpen={!collapsed.has(row.node.path)} toggle={() => toggle(row.node.path)} />)}
        </ul> : <ul className="jl-diff-rows" role="list" aria-label="차이 경로 목록">
          {changes.slice(0, size).map(change => <li className="jl-diff-row" key={change.path}>
            <div className="jl-diff-content"><code className="jl-diff-path" title={change.path}>{change.path}</code><Values change={change} /></div>
            <Kind kind={change.kind} />
          </li>)}
        </ul>}
        {more && <div className="jl-diff-more"><button type="button" onClick={() => setPage({ root, mode, size: size + pageSize })}>더 보기</button></div>}
      </> : <div className="jl-diff-empty">
        {isEmpty ? <><strong>비교할 JSON을 입력해 주세요.</strong><span>두 편집창에 JSON을 넣거나 예제 데이터로 시작할 수 있어요.</span><button type="button" onClick={onSample}>샘플 불러오기</button></>
          : error ? <strong>입력을 확인한 후 다시 비교해 주세요.</strong>
          : stale ? <strong>비교하기를 눌러 현재 원문의 차이를 확인하세요.</strong>
          : <><strong>변경된 내용이 없어요.</strong><span>두 JSON의 값과 구조가 같습니다.</span></>}
      </div>}
    </div>
  </section>
}
