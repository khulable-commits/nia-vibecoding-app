import type { Change } from '../../lib/diff'
type Part = Change['parts'][number]
export type Branch = { path: string; change?: Change; children: Map<Part, Branch> }
export type TreeRow = { node: Branch; label: string; depth: number; last: boolean; rails: boolean[] }
export const kinds = {
  added: { mark: '＋', label: '추가' },
  removed: { mark: '－', label: '삭제' },
  changed: { mark: '↔', label: '변경' },
} as const
export function makeTree(changes: Change[]): Branch {
  const root: Branch = { path: '$', children: new Map() }
  for (const change of changes) {
    let branch = root
    for (const part of change.parts) {
      let next = branch.children.get(part)
      if (!next) {
        const simple = typeof part === 'string' && /^[A-Za-z_$][\w$]*$/.test(part)
        const segment = typeof part === 'number' ? `[${part}]` : simple ? `.${part}` : `[${JSON.stringify(part)}]`
        next = { path: branch.path + segment, children: new Map() }
        branch.children.set(part, next)
      }
      branch = next
    }
    branch.change = change
  }
  return root
}
// An iterative preorder walk keeps large trees responsive and lets collapsed branches cost no rows.
export function treeRows(root: Branch, collapsed: ReadonlySet<string>, limit: number) {
  const rows: TreeRow[] = []
  if (limit <= 0) return rows
  const showRoot = !!root.change
  if (showRoot) {
    rows.push({ node: root, label: root.path, depth: 0, last: true, rails: [] })
    if (collapsed.has(root.path)) return rows
  }
  const stack: { cursor: IterableIterator<Branch>; remaining: number; depth: number; rails: boolean[]; prefixLength: number }[] = [
    { cursor: root.children.values(), remaining: root.children.size, depth: showRoot ? 1 : 0, rails: [], prefixLength: showRoot ? root.path.length : 0 },
  ]
  while (stack.length && rows.length < limit) {
    const frame = stack[stack.length - 1]
    const next = frame.cursor.next()
    if (next.done) { stack.pop(); continue }
    let node = next.value
    // Merge only structural groups; every actual change keeps its own visible row.
    while (!node.change && node.children.size === 1) {
      const child = node.children.values().next().value as Branch
      if (child.change || !child.children.size) break
      node = child
    }
    const last = --frame.remaining === 0
    const label = node.path.slice(frame.prefixLength).replace(/^\./, '')
    rows.push({ node, label, depth: frame.depth, last, rails: frame.rails })
    if (!collapsed.has(node.path) && node.children.size) {
      stack.push({ cursor: node.children.values(), remaining: node.children.size,
        depth: frame.depth + 1, rails: frame.depth > 0 ? [...frame.rails.slice(-8), !last] : [], prefixLength: node.path.length })
    }
  }
  return rows
}
export function displayValue(value: Change['before']): string {
  if (value === undefined) return '—'
  if (typeof value === 'string' && value.length > 200) return `${JSON.stringify(value.slice(0, 197))}…`
  try {
    const serialized = JSON.stringify(value) ?? '—'
    return serialized.length > 200 ? `${serialized.slice(0, 197)}…` : serialized
  } catch {
    return Array.isArray(value) ? '[…]' : '{…}'
  }
}
