import type { JsonValue, ParseResult } from './json'

const WILDCARD = Symbol('wildcard')
type Segment = string | number | typeof WILDCARD
export type PathMatch = {path:string;value:JsonValue;type:string;start:number;end:number}
export type PathResult = {matches:PathMatch[];message:string}
export function appendPath(path:string, key:string|number):string {
  if (typeof key === 'number') return `${path}[${key}]`
  return /^[A-Za-z_$][\w$]*$/.test(key) ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`
}
export function parsePath(input:string):Segment[] {
  const query = input.trim()
  let i = 0
  const segments:Segment[] = []
  const fail = (reason:string):never => { throw new Error(`${i + 1}번째 문자: ${reason}`) }
  if (!query) fail('탐색할 경로를 입력해 주세요.')
  if (query[i++] !== '$') fail('경로는 $로 시작해야 합니다.')
  const space = () => {while (/\s/.test(query[i] ?? '')) i++}
  function quoted():string {
    const quote = query[i++]
    let key = ''
    const escapes:Record<string,string> = {'n':'\n','r':'\r','t':'\t','b':'\b','f':'\f','/':'/','\\':'\\','"':'"',"'":"'"}
    while (i < query.length) {
      const char = query[i++]
      if (char === quote) return key
      if (char !== '\\') {
        if (char.charCodeAt(0) < 32) fail('키의 제어 문자는 이스케이프해야 합니다.')
        key += char
      } else {
        const code = query[i++]
        if (code === 'u') {
          const hex = query.slice(i,i+4)
          if (!/^[a-fA-F0-9]{4}$/.test(hex)) fail('유니코드 이스케이프를 확인해 주세요.')
          key += String.fromCharCode(parseInt(hex,16));i += 4
        } else if (Object.prototype.hasOwnProperty.call(escapes,code)) key += escapes[code]
        else fail('지원하지 않는 이스케이프입니다.')
      }
    }
    return fail('키의 닫는 따옴표가 필요합니다.')
  }
  while (i < query.length) {
    if (query[i] === '.') {
      i++
      if (query[i] === '*') {segments.push(WILDCARD);i++;continue}
      const start = i
      if (!/[\p{L}_$]/u.test(query[i] ?? '')) fail('점 뒤에 키 이름이 필요합니다.')
      while (i < query.length && /[\p{L}\p{M}\p{N}_$]/u.test(query[i])) i++
      segments.push(query.slice(start,i))
    } else if (query[i] === '[') {
      i++;space()
      if (query[i] === '"' || query[i] === "'") segments.push(quoted())
      else if (query[i] === '*') {segments.push(WILDCARD);i++}
      else {
        const start = i
        while (i < query.length && /\d/.test(query[i])) i++
        const digits = query.slice(start,i)
        if (!/^(0|[1-9]\d*)$/.test(digits) || !Number.isSafeInteger(Number(digits))) {
          fail('배열 인덱스, 따옴표로 감싼 키 또는 *를 사용해 주세요.')
        }
        segments.push(Number(digits))
      }
      space()
      if (query[i] !== ']') fail('닫는 대괄호(])가 필요합니다.')
      i++
    } else fail('지원하지 않는 표기입니다. 점 또는 대괄호로 경로를 연결하세요.')
  }
  return segments
}
export function findPath(query:string, parsed:ParseResult):PathResult {
  if (!parsed.ok) return {matches:[],message:'패널 A에 유효한 JSON을 입력한 후 탐색해 주세요.'}
  try {
    const segments = parsePath(query)
    let items:{path:string;value:JsonValue}[] = [{path:'$',value:parsed.value!}]
    for (const part of segments) {
      const next:typeof items = []
      for (const {path,value} of items) {
        if (value === null || typeof value !== 'object') continue
        if (part === WILDCARD) {
          for (const [key,child] of Object.entries(value)) {
            next.push({path:appendPath(path,Array.isArray(value)?+key:key),value:child})
          }
        } else if (typeof part === 'number' ? Array.isArray(value) : !Array.isArray(value)) {
          if (Object.prototype.hasOwnProperty.call(value, part)) {
            next.push({path:appendPath(path,part),value:value[part]})
          }
        }
      }
      items = next
      if (!items.length) break
    }
    const matches = items.map(({path,value}) => ({path,value,...parsed.ranges.get(path)!,
      type:value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value}))
    return {matches,message:matches.length?'':'일치하는 경로가 없습니다. 키 이름과 배열 인덱스를 확인하세요.'}
  } catch (e) {
    return {matches:[],message:`경로 문법을 확인해 주세요. ${e instanceof Error ? e.message : ''}`}
  }
}
// 자체 검증: findPath('$.users[*].name', parseJson('{"users":[{"name":"A"},{"name":"B"}]}'))
// → A, B 두 문자열과 정확한 원문 범위. $["a.b"]는 점이 포함된 단일 키를 찾는다.
// parsePath('$..name')은 미지원 문법, 정상 경로 $.missing은 0개 일치로 구분된다.
