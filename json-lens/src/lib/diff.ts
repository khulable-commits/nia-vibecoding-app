import type { JsonValue } from './json'
import { appendPath } from './path'
export type Change = {
  kind:'added'|'removed'|'changed'; path:string; parts:(string|number)[]; before?:JsonValue; after?:JsonValue
}
const typeOf = (v:JsonValue) => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v
const own = (v:JsonValue,key:string|number) => Object.prototype.hasOwnProperty.call(v,key)
// An explicit stack follows the same depth-first recursion without relying on the JS call stack.
export function diffJson(a:JsonValue,b:JsonValue):Change[] {
  const result:Change[] = []
  type Task = {path:string;parts:(string|number)[];a?:JsonValue;b?:JsonValue}
  const stack:Task[] = [{path:'$',parts:[],a,b}]
  while (stack.length) {
    const {path,parts,a:before,b:after} = stack.pop()!
    if (before === after) continue
    if (before === undefined) {result.push({path,parts,kind:'added',after});continue}
    if (after === undefined) {result.push({path,parts,kind:'removed',before});continue}
    if (typeOf(before) !== typeOf(after) || typeof before !== 'object' || before === null) {
      result.push({path,parts,kind:'changed',before,after});continue
    }
    const keys = Array.isArray(before) ? Array.from({length:Math.max(before.length,(after as JsonValue[]).length)},(_,i)=>i)
      : [...new Set([...Object.keys(before),...Object.keys(after as object)])]
    for (let i=keys.length-1;i>=0;i--) {
      const k = keys[i]
      stack.push({path:appendPath(path,k),parts:[...parts,k],
        a:own(before,k) ? before[k] : undefined,b:own(after,k) ? after[k] : undefined})
    }
  }
  return result
}
// 자체 검증: diffJson({a:[1,2],old:true},{a:[1,"2",3],new:false})
// → $.a[1] 변경, $.a[2] 추가, $.old 삭제, $.new 추가.
// diffJson({items:[]},{items:{}}) → $.items의 타입 변경 한 건 (하위 키는 중복 집계하지 않음).
export function changedLines(text:string,ranges:Map<string,{start:number;end:number}>,changes:Change[],side:'A'|'B') {
  const marks = new Map<number,'removed'|'added'>()
  const starts = [0]
  for (let i=0;i<text.length;i++) {
    if (text[i] === '\r') { if (text[i+1] === '\n') i++; starts.push(i+1) }
    else if (text[i] === '\n') starts.push(i+1)
  }
  function lineAt(offset:number) {
    let lo = 0, hi = starts.length
    while (lo < hi) { const m = (lo+hi)>>>1; if (starts[m] <= offset) lo=m+1;else hi=m }
    return lo
  }
  for (const change of changes) {
    if (side === 'A' && change.kind === 'added' || side === 'B' && change.kind === 'removed') continue
    const range = ranges.get(change.path)
    if (!range) continue
    const last = lineAt(Math.max(range.start,range.end-1))
    for (let i=lineAt(range.start);i<=last;i++) marks.set(i,side==='A'?'removed':'added')
  }
  return marks
}
