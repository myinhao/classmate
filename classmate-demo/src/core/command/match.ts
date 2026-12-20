import type { CommandDef } from './types'

/**
 * 自然语言 → 命令的匹配。
 * 只做「够用且可解释」的四级匹配：等值 → 包含 → 二元组相似度，最后给置信度。
 * 低置信度不猜着执行，由调用方复述并给候选。
 */

const PUNCT = /[\s，。！？、,.!?；;：:"'“”‘’（）()【】[\]…—－-]/g

function norm(text: string) {
  return text.toLowerCase().replace(PUNCT, '')
}

function bigrams(text: string) {
  const chars = [...text]
  const set: string[] = []
  for (let i = 0; i < chars.length - 1; i += 1) set.push(chars[i] + chars[i + 1])
  return set.length ? set : chars
}

/** Dice 系数：中文短句上比编辑距离更稳，且不依赖分词 */
function dice(a: string, b: string) {
  const left = bigrams(a)
  const right = bigrams(b)
  if (!left.length || !right.length) return 0
  const pool = [...right]
  let hit = 0
  left.forEach((gram) => {
    const index = pool.indexOf(gram)
    if (index >= 0) {
      hit += 1
      pool.splice(index, 1)
    }
  })
  return (2 * hit) / (left.length + right.length)
}

function scoreOne(text: string, phrase: string) {
  const t = norm(text)
  const p = norm(phrase)
  if (!t || !p) return 0
  if (t === p) return 1
  if (p.length >= 2 && t.includes(p)) return Math.min(0.96, 0.84 + (p.length / t.length) * 0.12)
  if (t.length >= 2 && p.includes(t)) return Math.min(0.9, 0.74 + (t.length / p.length) * 0.1)
  return dice(t, p) * 0.72
}

export interface CommandMatch {
  def: CommandDef
  score: number
}

export function matchCommand(text: string, list: CommandDef[]): CommandMatch[] {
  const ranked = list
    .map((def) => {
      const phrases = [def.title, def.id, ...(def.utterances ?? [])]
      const score = Math.max(...phrases.map((phrase) => scoreOne(text, phrase)))
      return { def, score }
    })
    .filter((item) => item.score > 0.34)
    .sort((a, b) => b.score - a.score)
  return ranked.slice(0, 3)
}

/** 高置信：分数过线，且与第二名拉开差距（避免「都像」时瞎猜） */
export function isConfident(ranked: CommandMatch[]) {
  const [first, second] = ranked
  if (!first || first.score < 0.7) return false
  if (second && first.score - second.score < 0.06) return false
  return true
}
