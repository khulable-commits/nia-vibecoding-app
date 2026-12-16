import { parseJson, formatJson, sortKeys } from './json'
import { findPath, parsePath } from './path'
import { diffJson, changedLines } from './diff'
import { presets } from './presets'

// Explicit opt-in self-check; never runs while typing or in production UI.
// 개발 콘솔: (await import('./src/lib/selfcheck.ts')).verifyJsonLens()
export function verifyJsonLens() {
  let checks = 0
  function expect(condition:boolean, message:string) {
    if (!condition) throw new Error(`검증 실패: ${message}`)
    checks++
  }
  for (const text of ['null','false','true','0','-12.3e+2','""','"\\uAC00"','{}','[]','[1,null,{},"x"]']) {
    const parsed = parseJson(text)
    expect(parsed.ok,`정상 원문 ${text}`)
    expect(JSON.stringify(parsed.value) === JSON.stringify(JSON.parse(text)),`값 보존 ${text}`)
    expect(text.slice(parsed.ranges.get('$')!.start,parsed.ranges.get('$')!.end) === text,'루트 범위')
  }
  for (const text of ['', '[1,]', '{"a":1,}', '{x:1}', '[01]', '[+1]', '[.5]', 'true false', '"\\q"']) {
    const {ok,error} = parseJson(text)
    expect(!ok && !!error?.message && error.line >= 1 && error.column >= 1,'미완성·오류 거부')
  }
  expect(parseJson('{\n  "x": \n}').error?.line === 3,'오류 줄 번호')
  const nested = parseJson('{"z":[{"c":2,"a":1},0],"a":"테스트"}')
  const sorted = sortKeys(nested.value!)
  expect(formatJson(sorted,0) === '{"a":"테스트","z":[{"a":1,"c":2},0]}','재귀 키 정렬·압축')
  expect(formatJson(sorted,'\t').includes('\n\t"a"'),'탭 들여쓰기')
  expect(formatJson(sorted,4).includes('\n    "a"'),'네 칸 들여쓰기')
  const special = parseJson('{"a.b":{"한글":[null,0]},"__proto__":"safe","*":true}')
  expect(special.ok && special.keyCount === 4,'특수 키와 전체 키 개수')
  const match = findPath('$["a.b"].한글[1]',special).matches[0]
  expect(match?.value === 0 && match.type === 'number','유니코드·인덱스 탐색')
  expect(findPath("$['*']",special).matches[0]?.value === true,'따옴표 별표는 리터럴')
  expect(findPath('$.constructor',special).matches.length === 0,'상속된 키는 제외')
  let unsupported = false
  try { parsePath('$..a') } catch { unsupported=true }
  expect(unsupported,'미지원 경로 구분')
  expect(diffJson({v:[]},{v:{a:1}}).length === 1,'타입 교체는 한 건')
  expect(diffJson([1,'x'],['x',1]).every(c => c.kind==='changed'),'배열 인덱스 비교')
  expect(diffJson({a:1,b:2},{b:2,a:1}).length===0,'객체 키 순서 무시')
  for (const preset of presets) {
    const a = parseJson(preset.a), b = parseJson(preset.b)
    expect(a.ok && b.ok,'샘플 유효성')
    const paths = findPath(preset.query,a)
    expect(paths.matches.length === 1,'프리셋 기본 탐색')
    for (const m of paths.matches) {
      expect(JSON.stringify(JSON.parse(preset.a.slice(m.start,m.end))) === JSON.stringify(m.value),'원문 범위와 값 일치')
    }
    const changes = diffJson(a.value!, b.value!)
    expect(['added','removed','changed'].every(kind => changes.some(c => c.kind === kind)),'세 가지 차이 제공')
    if (preset.id === 'users') {
      expect(changes.length === 5 && changes.filter(c=>c.kind==='added').length===2,'첫 화면 요약')
      expect(changedLines(preset.a,a.ranges,changes,'A').get(6)==='removed','원본의 변경 줄 강조')
      expect(findPath('$.users[*].name',a).matches.length===2,'여러 경로 탐색')
    }
  }
  return `총 ${checks}개 검증 통과`
}
