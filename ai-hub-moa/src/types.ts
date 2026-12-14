export type Category = '전체' | '대화' | '개인비서' | '검색' | '창작'
export interface CardInput {
  name: string
  description: string
  category: string
  url: string
  deeplink: string
}
export interface Card extends CardInput {
  id: string
  logo: string
  favorite: boolean
  uses: number
  last_used: string | null
}
export interface PromptRecord { text: string; used_at: string }
export interface Settings { category: string; sort: 'recent' | 'name' }
export interface Workspace { cards: Card[]; prompts: PromptRecord[]; settings: Settings }
export const categories: Category[] = ['전체', '대화', '개인비서', '검색', '창작']
