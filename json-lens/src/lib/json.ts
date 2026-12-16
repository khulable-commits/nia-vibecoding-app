// JsonLens — JSON 유효성 검사 · 포매팅 · 키 정렬 유틸리티
// 외부 라이브러리 없이 직접 구현한 재귀 하강(recursive descent) 파서와 직렬화기입니다.
// ranges는 원문(text) 기준의 0부터 시작하는 오프셋이며 end는 포함하지 않는 끝 위치입니다.
// 경로 표기: 루트 '$', 일반 키 '$.key', 특수 키 '$["key.with.dot"]', 배열 '$[0]'
// (객체 키가 /^[A-Za-z_$][\w$]*$/ 를 만족할 때만 점 표기, 그 외에는 JSON.stringify 한 대괄호 표기)

export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue }

export type ParseResult = {
  ok: boolean
  value?: JsonValue
  error?: { line: number; column: number; message: string }
  ranges: Map<string, { start: number; end: number }>
  keyCount: number
  type: string
}

class JsonSyntaxError extends Error {
  index: number
  constructor(index: number, message: string) {
    super(message)
    this.name = 'JsonSyntaxError'
    this.index = index
  }
}

const SIMPLE_KEY = /^[A-Za-z_$][\w$]*$/

function isDigitCode(code: number): boolean {
  return code >= 0x30 && code <= 0x39
}

function isHexCode(code: number): boolean {
  return (
    (code >= 0x30 && code <= 0x39) ||
    (code >= 0x41 && code <= 0x46) ||
    (code >= 0x61 && code <= 0x66)
  )
}

function childKeyPath(base: string, key: string): string {
  return SIMPLE_KEY.test(key) ? base + '.' + key : base + '[' + JSON.stringify(key) + ']'
}

function valueType(value: JsonValue): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  return typeof value // 'object' | 'string' | 'number' | 'boolean'
}

function locate(text: string, index: number): { line: number; column: number } {
  const limit = Math.max(0, Math.min(index, text.length))
  let line = 1
  let column = 1
  for (let k = 0; k < limit; k++) {
    const code = text.charCodeAt(k)
    if (code === 10) {
      line++
      column = 1
    } else if (code === 13) {
      line++
      column = 1
      if (k + 1 < limit && text.charCodeAt(k + 1) === 10) k++
    } else {
      column++
    }
  }
  return { line, column }
}

function showChar(ch: string): string {
  if (ch === '\n') return '\\n'
  if (ch === '\r') return '\\r'
  if (ch === '\t') return '\\t'
  return ch
}

function defineKey(target: { [key: string]: JsonValue }, key: string, value: JsonValue): void {
  // '__proto__' 같은 특수 키도 일반 데이터 속성으로 안전하게 보관합니다.
  Object.defineProperty(target, key, {
    value,
    writable: true,
    enumerable: true,
    configurable: true,
  })
}

/**
 * JSON 문자열을 직접 파싱합니다. (JSON.parse를 감싸지 않음)
 * 성공 시 값과 모든 값 경로의 원문 범위, 전체 키 수, 최상위 타입을 반환합니다.
 * 실패 시 1부터 시작하는 line/column과 한국어 오류 메시지를 반환합니다.
 */
export function parseJson(text: string): ParseResult {
  const source = typeof text === 'string' ? text : String(text ?? '')
  const len = source.length
  let i = 0
  let keyCount = 0
  const ranges = new Map<string, { start: number; end: number }>()

  function fail(index: number, message: string): never {
    throw new JsonSyntaxError(index, message)
  }

  function skipWhitespace(): void {
    while (i < len) {
      const code = source.charCodeAt(i)
      // JSON 공백은 스페이스, 탭, LF, CR만 허용합니다.
      if (code === 0x20 || code === 0x09 || code === 0x0a || code === 0x0d) i++
      else break
    }
  }

  function parseString(): string {
    // source[i] === '"' 인 상태에서 호출됩니다.
    i++
    let out = ''
    let chunkStart = i
    while (i < len) {
      const code = source.charCodeAt(i)
      if (code === 0x22) {
        out += source.slice(chunkStart, i)
        i++
        return out
      }
      if (code === 0x5c) {
        out += source.slice(chunkStart, i)
        i++
        if (i >= len) fail(i, '문자열이 닫히지 않았습니다.')
        const esc = source[i]
        if (esc === '"') { out += '"'; i++ }
        else if (esc === '\\') { out += '\\'; i++ }
        else if (esc === '/') { out += '/'; i++ }
        else if (esc === 'b') { out += '\b'; i++ }
        else if (esc === 'f') { out += '\f'; i++ }
        else if (esc === 'n') { out += '\n'; i++ }
        else if (esc === 'r') { out += '\r'; i++ }
        else if (esc === 't') { out += '\t'; i++ }
        else if (esc === 'u') {
          for (let k = 1; k <= 4; k++) {
            if (i + k >= len) fail(len, '유니코드 이스케이프는 4자리 16진수여야 합니다.')
            if (!isHexCode(source.charCodeAt(i + k))) {
              fail(i + k, '유니코드 이스케이프는 4자리 16진수여야 합니다.')
            }
          }
          out += String.fromCharCode(parseInt(source.slice(i + 1, i + 5), 16))
          i += 5
        } else {
          fail(i, "알 수 없는 이스케이프 문자 '\\" + esc + "'입니다.")
        }
        chunkStart = i
        continue
      }
      if (code < 0x20) {
        fail(i, '문자열 안에는 제어 문자를 쓸 수 없습니다.')
      }
      i++
    }
    fail(len, '문자열이 닫히지 않았습니다.')
  }

  function parseNumber(): number {
    const start = i
    if (source.charCodeAt(i) === 0x2d) {
      i++
      if (i >= len) fail(i, '숫자가 올바르지 않습니다.')
    }
    const first = source.charCodeAt(i)
    if (first === 0x30) {
      i++
      if (i < len && isDigitCode(source.charCodeAt(i))) {
        fail(i, '숫자 앞에 불필요한 0이 있습니다.')
      }
    } else if (isDigitCode(first)) {
      i++
      while (i < len && isDigitCode(source.charCodeAt(i))) i++
    } else {
      fail(i, '숫자가 올바르지 않습니다.')
    }
    if (i < len && source.charCodeAt(i) === 0x2e) {
      i++
      if (i >= len || !isDigitCode(source.charCodeAt(i))) {
        fail(i, '소수점 뒤에 숫자가 필요합니다.')
      }
      while (i < len && isDigitCode(source.charCodeAt(i))) i++
    }
    if (i < len && (source.charCodeAt(i) === 0x65 || source.charCodeAt(i) === 0x45)) {
      i++
      if (i < len && (source.charCodeAt(i) === 0x2b || source.charCodeAt(i) === 0x2d)) i++
      if (i >= len || !isDigitCode(source.charCodeAt(i))) {
        fail(i, '지수 표기 뒤에 숫자가 필요합니다.')
      }
      while (i < len && isDigitCode(source.charCodeAt(i))) i++
    }
    const raw = source.slice(start, i)
    const value = Number(raw)
    if (!Number.isFinite(value)) {
      fail(start, '숫자가 표현할 수 있는 범위를 벗어났습니다.')
    }
    return value
  }

  function parseLiteral(word: 'true' | 'false' | 'null'): JsonValue {
    for (let k = 0; k < word.length; k++) {
      if (i + k >= len) fail(len, '값이 예상보다 일찍 끝났습니다.')
      if (source[i + k] !== word[k]) fail(i + k, "알 수 없는 값입니다.")
    }
    i += word.length
    if (word === 'null') return null
    return word === 'true'
  }

  function parseArray(path: string): JsonValue[] {
    i++ // '['
    const array: JsonValue[] = []
    skipWhitespace()
    if (i < len && source[i] === ']') {
      i++
      return array
    }
    while (true) {
      skipWhitespace()
      if (i >= len) fail(i, '배열을 닫는 대괄호(])가 필요합니다.')
      array.push(parseValue(path + '[' + array.length + ']'))
      skipWhitespace()
      if (i >= len) fail(i, '배열을 닫는 대괄호(])가 필요합니다.')
      const ch = source[i]
      if (ch === ',') {
        i++
        skipWhitespace()
        if (i >= len || source[i] === ']') {
          fail(i, '마지막 쉼표 뒤에는 값이 와야 합니다.')
        }
        continue
      }
      if (ch === ']') {
        i++
        return array
      }
      fail(i, '쉼표(,) 또는 닫는 대괄호(])가 필요합니다.')
    }
  }

  function parseObject(path: string): { [key: string]: JsonValue } {
    i++ // '{'
    const object: { [key: string]: JsonValue } = {}
    skipWhitespace()
    if (i < len && source[i] === '}') {
      i++
      return object
    }
    while (true) {
      skipWhitespace()
      if (i >= len) fail(i, '객체를 닫는 중괄호(})가 필요합니다.')
      if (source[i] !== '"') {
        fail(i, '객체의 키는 큰따옴표로 감싼 문자열이어야 합니다.')
      }
      const key = parseString()
      keyCount++
      skipWhitespace()
      if (i >= len || source[i] !== ':') {
        fail(i, '키 뒤에 쌍점(:)이 필요합니다.')
      }
      i++
      const value = parseValue(childKeyPath(path, key))
      defineKey(object, key, value)
      skipWhitespace()
      if (i >= len) fail(i, '객체를 닫는 중괄호(})가 필요합니다.')
      const ch = source[i]
      if (ch === ',') {
        i++
        skipWhitespace()
        if (i >= len || source[i] === '}') {
          fail(i, '마지막 쉼표 뒤에는 키가 와야 합니다.')
        }
        continue
      }
      if (ch === '}') {
        i++
        return object
      }
      fail(i, '쉼표(,) 또는 닫는 중괄호(})가 필요합니다.')
    }
  }

  function parseValue(path: string): JsonValue {
    skipWhitespace()
    if (i >= len) fail(i, 'JSON 값이 필요합니다.')
    const start = i
    const ch = source[i]
    let value: JsonValue
    if (ch === '{') value = parseObject(path)
    else if (ch === '[') value = parseArray(path)
    else if (ch === '"') value = parseString()
    else if (ch === '-' || isDigitCode(source.charCodeAt(i))) value = parseNumber()
    else if (ch === 't') value = parseLiteral('true')
    else if (ch === 'f') value = parseLiteral('false')
    else if (ch === 'n') value = parseLiteral('null')
    else fail(i, "예상하지 못한 문자 '" + showChar(ch) + "'입니다.")
    ranges.set(path, { start, end: i })
    return value
  }

  try {
    skipWhitespace()
    if (i >= len) fail(i, 'JSON 값이 필요합니다.')
    const value = parseValue('$')
    skipWhitespace()
    if (i < len) {
      fail(i, 'JSON 값 뒤에 추가 문자가 있습니다.')
    }
    return {
      ok: true,
      value,
      ranges,
      keyCount,
      type: valueType(value),
    }
  } catch (error) {
    if (error instanceof JsonSyntaxError) {
      const where = locate(source, error.index)
      return {
        ok: false,
        error: { line: where.line, column: where.column, message: error.message },
        ranges: new Map(),
        keyCount: 0,
        type: '',
      }
    }
    if (error instanceof RangeError) {
      return {
        ok: false,
        error: { line: 1, column: 1, message: '중첩이 너무 깊어 JSON을 해석할 수 없습니다.' },
        ranges: new Map(),
        keyCount: 0,
        type: '',
      }
    }
    throw error
  }
}

/**
 * JsonValue를 JSON 문자열로 직렬화합니다.
 * indent가 0(또는 빈 문자열)이면 압축, 숫자면 그 수만큼의 공백, 문자열이면 그 문자열을 한 단계 들여쓰기로 사용합니다.
 * 객체 키 순서는 value의 순서를 그대로 따릅니다. (정렬은 sortKeys 사용)
 */
export function formatJson(value: JsonValue, indent: string | number = 2): string {
  let unit: string
  if (typeof indent === 'number') {
    const width = Number.isFinite(indent) ? Math.min(10, Math.max(0, Math.floor(indent))) : 0
    unit = ' '.repeat(width)
  } else if (typeof indent === 'string') {
    unit = indent.slice(0, 10)
  } else {
    unit = '  '
  }
  const compact = unit.length === 0

  function quote(str: string): string {
    const quoted = JSON.stringify(str)
    return quoted === undefined ? '""' : quoted
  }

  function write(current: JsonValue, depth: number): string {
    if (current === null) return 'null'
    const kind = typeof current
    if (kind === 'string') return quote(current as string)
    if (kind === 'number') {
      return Number.isFinite(current as number) ? String(current) : 'null'
    }
    if (kind === 'boolean') return current ? 'true' : 'false'
    if (Array.isArray(current)) {
      if (current.length === 0) return '[]'
      if (compact) {
        return '[' + current.map(item => write(item, depth + 1)).join(',') + ']'
      }
      const pad = unit.repeat(depth + 1)
      const closePad = unit.repeat(depth)
      return '[\n' + current.map(item => pad + write(item, depth + 1)).join(',\n') + '\n' + closePad + ']'
    }
    if (kind === 'object') {
      const object = current as { [key: string]: JsonValue }
      const keys = Object.keys(object)
      const parts: string[] = []
      for (const key of keys) {
        const child = object[key]
        if (child === undefined) continue
        parts.push(quote(key) + (compact ? ':' : ': ') + write(child, depth + 1))
      }
      if (parts.length === 0) return '{}'
      if (compact) return '{' + parts.join(',') + '}'
      const pad = unit.repeat(depth + 1)
      const closePad = unit.repeat(depth)
      return '{\n' + parts.map(part => pad + part).join(',\n') + '\n' + closePad + '}'
    }
    return 'null'
  }

  return write(value, 0)
}

/**
 * 객체의 키를 재귀적으로 정렬한 새 JsonValue를 반환합니다.
 * 배열의 순서는 그대로 유지하며, 원본 값을 변경하지 않습니다.
 * 키 정렬은 유니코드 코드 단위 기준의 기본 문자열 정렬(Object.keys().sort())을 사용합니다.
 */
export function sortKeys(value: JsonValue): JsonValue {
  if (Array.isArray(value)) {
    return value.map(item => sortKeys(item))
  }
  if (value !== null && typeof value === 'object') {
    const source = value as { [key: string]: JsonValue }
    const sorted: { [key: string]: JsonValue } = {}
    const keys = Object.keys(source).sort()
    for (const key of keys) {
      const child = source[key]
      if (child === undefined) continue
      defineKey(sorted, key, sortKeys(child))
    }
    return sorted
  }
  return value
}

/*
 * [자체 검증 예제 — 개발 중 콘솔에서 아래 주석을 풀어 확인할 수 있습니다]

 * 1) 정상 파싱과 원문 위치
 *    const r = parseJson('{"users":[{"name":"Alice"}],"n":2}')
 *    r.ok === true, r.type === 'object', r.keyCount === 3
 *    r.ranges.get('$')                -> { start: 0,  end: 34 }   전체 값
 *    r.ranges.get('$.users')          -> { start: 9,  end: 27 }   [{"name":"Alice"}]
 *    r.ranges.get('$.users[0]')       -> { start: 10, end: 26 }   {"name":"Alice"}
 *    r.ranges.get('$.users[0].name')  -> { start: 18, end: 25 }   "Alice" (따옴표 포함)
 *    r.ranges.get('$.n')              -> { start: 32, end: 33 }   2
 *    JSON.stringify(r.value) === '{"users":[{"name":"Alice"}],"n":2}'
 *
 * 2) 특수 키 경로 표기
 *    const s = parseJson('{"a_b":{"0":"x"},"a.b":1,"한글":2}')
 *    s.ranges.has('$.a_b["0"]') === true   // '0'은 ASCII 키 규칙에 맞지 않아 대괄호 표기
 *    s.ranges.has('$["a.b"]') === true
 *    s.ranges.has('$["한글"]') === true
 *
 * 3) 한국어 오류와 정확한 줄·열
 *    parseJson('{"a":1,}')       -> ok:false, error:{ line:1, column:8, message:'마지막 쉼표 뒤에는 키가 와야 합니다.' }
 *    parseJson('[1, 2,]')        -> ok:false, error:{ line:1, column:7, message:'마지막 쉼표 뒤에는 값이 와야 합니다.' }
 *    parseJson('{"a" 1}')        -> ok:false, error:{ line:1, column:6, message:'키 뒤에 쌍점(:)이 필요합니다.' }
 *    parseJson('{\n  "a": 1,\n  "b": }\n}')
 *                                -> ok:false, error:{ line:3, column:8, message:"예상하지 못한 문자 '}'입니다." }
 *    parseJson('01')             -> ok:false, error:{ line:1, column:2, message:'숫자 앞에 불필요한 0이 있습니다.' }
 *    parseJson('1.')             -> ok:false, error:{ line:1, column:3, message:'소수점 뒤에 숫자가 필요합니다.' }
 *    parseJson('"abc')           -> ok:false, error:{ line:1, column:5, message:'문자열이 닫히지 않았습니다.' }
 *    parseJson('"\\x"')           -> ok:false, error:{ line:1, column:3, message:"알 수 없는 이스케이프 문자 '\\x'입니다." }
 *    parseJson('true false')     -> ok:false, error:{ line:1, column:6, message:'JSON 값 뒤에 추가 문자가 있습니다.' }
 *    parseJson('')               -> ok:false, error:{ line:1, column:1, message:'JSON 값이 필요합니다.' }
 *    parseJson('{"__proto__":{"x":1}}').value -> own property '__proto__'를 가진 일반 객체
 *
 * 4) 포매팅
 *    const v = parseJson('{"b":1,"a":[2,3]}').value!
 *    formatJson(v, 2)
 *      -> '{\n  "b": 1,\n  "a": [\n    2,\n    3\n  ]\n}'
 *    formatJson(v, 0)   -> '{"b":1,"a":[2,3]}'
 *    formatJson(v, '\t') -> '{\n\t"b": 1,\n\t"a": [\n\t\t2,\n\t\t3\n\t]\n}'
 *    formatJson(null, 2) === 'null', formatJson([], 2) === '[]', formatJson({}, 2) === '{}'
 *
 * 5) 키 정렬 (중첩 객체 재귀, 배열 순서 유지, 원본 불변)
 *    const sorted = sortKeys({ b: 1, a: { z: 1, y: [3, { d: 1, c: 2 }] } })
 *    formatJson(sorted, 0) === '{"a":{"y":[3,{"c":2,"d":1}],"z":1},"b":1}'
 *    JSON.stringify(sortKeys({ a: [2, 1] })) === '{"a":[2,1]}'
 */
