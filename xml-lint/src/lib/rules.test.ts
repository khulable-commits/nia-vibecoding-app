import { describe, expect, it } from 'vitest'
import { lintXml } from './rules'
const all = new Set(['XML-SYNTAX','DUP-TAG','DUP-KEY','ATTR-UNKNOWN','ATTR-EMPTY','ATTR-CASE','ATTR-DEPRECATED','FORMAT-BLANK'])
describe('XML lint rules', () => {
  it('중복 키를 오류로 찾는다', () => expect(lintXml('<c><x key="a"/><x key="a"/></c>',all).issues.some((item) => item.ruleId === 'DUP-KEY')).toBe(true))
  it('문법 오류를 찾는다', () => expect(lintXml('<c></x>',all).issues[0].severity).toBe('ERROR'))
  it('빈 값을 경고한다', () => expect(lintXml('<c name=" "/>',all).issues.some((item) => item.ruleId === 'ATTR-EMPTY')).toBe(true))
})
