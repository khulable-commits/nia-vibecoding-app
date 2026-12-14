import { categories } from '../types'
import type { Card, PromptRecord, Workspace } from '../types'

// Built-in service definitions are available before the first database response.
// Saved settings, usage, and even an intentionally empty library always take precedence.
const builtins = [
  ['chatgpt', 'ChatGPT', '아이디어부터 문제 해결까지, 다재다능한 AI 파트너', '대화', 'https://chatgpt.com'],
  ['claude', 'Claude', '긴 문서 분석과 섬세한 글쓰기를 돕는 AI', '대화', 'https://claude.ai'],
  ['gemini', 'Gemini', '일상 질문부터 복잡한 작업까지 돕는 AI 비서', '개인비서', 'https://gemini.google.com'],
  ['perplexity', 'Perplexity', '출처와 함께 답을 찾는 AI 검색 서비스', '검색', 'https://www.perplexity.ai'],
  ['grok', 'Grok', '시사 이슈를 탐색하고 질문에 답하는 AI', '검색', 'https://grok.com'],
  ['pickle', 'Pickle', '일상과 업무를 돕는 AI 비서', '개인비서', ''],
  ['muse', 'Muse', '아이디어를 콘텐츠로 만드는 AI 창작 도구', '창작', ''],
]

export function initialWorkspace(): Workspace {
  return {
    cards: builtins.map(([id, name, description, category, url]) => ({
      id, name, description, category, url, logo: id,
      deeplink: '', favorite: false, uses: 0, last_used: null,
    })),
    prompts: [],
    settings: { category: '전체', sort: 'recent' },
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCard(value: unknown): value is Card {
  if (!record(value)) return false
  return ['id', 'name', 'description', 'category', 'url', 'deeplink', 'logo']
    .every(key => typeof value[key] === 'string')
    && typeof value.favorite === 'boolean'
    && typeof value.uses === 'number' && Number.isSafeInteger(value.uses) && value.uses >= 0
    && (value.last_used === null || typeof value.last_used === 'string')
}

function isPrompt(value: unknown): value is PromptRecord {
  return record(value) && typeof value.text === 'string' && typeof value.used_at === 'string'
}

export function isWorkspace(value: unknown): value is Workspace {
  if (!record(value) || !record(value.settings)) return false
  const { category, sort } = value.settings
  return categories.some(item => item === category) && (sort === 'recent' || sort === 'name')
    && Array.isArray(value.cards) && value.cards.every(isCard)
    && Array.isArray(value.prompts) && value.prompts.every(isPrompt)
}
