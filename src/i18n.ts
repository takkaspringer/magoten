/// <reference types="vite/client" />

import { english } from './english'

export type Language = 'ja' | 'en'
const storageKey = 'magoten-locale'

function preference(): Language {
  try {
    const stored = localStorage.getItem(storageKey)
    if (stored === 'ja' || stored === 'en') return stored
  } catch { /* Storage can be unavailable in embedded browsers. */ }
  return navigator.language.toLowerCase().startsWith('ja') ? 'ja' : 'en'
}

let current = preference()
export const language = () => current

export function setLanguage(value: Language) {
  current = value
  try { localStorage.setItem(storageKey, value) } catch { /* Keep the selection for this session. */ }
}

const formats: Array<[RegExp, (...values: string[]) => string]> = [
  [/^Lv (\d+) 経験値 (\d+)$/, (_, level, xp) => `Lv ${level}, ${xp} XP`],
  [/^(.+) · (.+)を助けよう$/, (_, district, name) => `${tr(district)} · Help ${tr(name)}`],
  [/^(.+)の背中$/, (_, name) => `${tr(name)} · Back Battle`],
  [/^Lv (\d+) · (.+)$/, (_, level, notice) => `Lv ${level} · ${tr(notice)}`],
  [/^星 (\d+)$/, (_, count) => `${count} / 3 stars`],
  [/^最大コンボ (\d+)　ノミ退治 (\d+)匹$/, (_, chain, fleas) => `Max combo ${chain} · Fleas hit ${fleas}`],
  [/^最大コンボ (.+)　退治 (\d+)匹$/, (_, chain, fleas) => `Max combo ${chain} · Fleas hit ${fleas}`],
  [/^自己ベスト ([\d,]+)点$/, (_, points) => `Personal best ${points} pts`],
  [/^救出 (\d+ \/ \d+)　ノミ討伐 (\d+)匹$/, (_, rescues, fleas) => `Rescued ${rescues} · Fleas hit ${fleas}`],
  [/^背中の勇者モード　最高 ([\d,]+)点$/, (_, points) => `Hero Challenge best · ${points} pts`],
  [/^最高 (.+)　最速 (.+)$/, (_, points, time) => `Best ${tr(points)} · Fastest ${time}`],
  [/^([\d,]+)点$/, (_, points) => `${points} pts`],
  [/^(\d+)回$/, (_, count) => count],
  [/^あと (\d+)(?:匹|か所)$/, (_, count) => `${count} left`],
  [/^留め具 あと (\d+)個$/, (_, count) => `Clasps left: ${count}`],
  [/^めくる場所 あと (\d+)か所$/, (_, count) => `Flaps left: ${count}`],
  [/^残り (\d+)秒$/, (_, count) => `${count}s left`],
  [/^(\d+)秒$/, (_, count) => `${count}s`],
  [/^(\d+)コンボ$/, (_, count) => `${count} combo`],
]

const japanese = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u

export function tr(value: string): string {
  if (current === 'ja' || !japanese.test(value)) return value
  if (Object.hasOwn(english, value)) return english[value]
  for (const [pattern, translate] of formats) {
    const match = value.match(pattern)
    if (match) return translate(...match)
  }
  if (import.meta.env.DEV) console.warn('Missing English translation:', value)
  return value
}

// Translate authored text and accessible names while leaving HTML and inputs intact.
export function localize(root: HTMLElement) {
  if (current === 'ja') return
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const authoredLanguage = node.parentElement?.closest('[lang]')
    if (authoredLanguage && root.contains(authoredLanguage)) continue
    const value = node.nodeValue ?? ''
    const trimmed = value.trim()
    if (trimmed) node.nodeValue = value.replace(trimmed, () => tr(trimmed))
  }
  for (const el of root.querySelectorAll('[aria-label]')) {
    el.setAttribute('aria-label', tr(el.getAttribute('aria-label')!))
  }
}
