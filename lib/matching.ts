import type { Item, MatchLabel, MatchResult } from './types'

const STOPWORDS = new Set(
  'a an the and or of in on at to for with near by from my it its is was this that some very has have had one two inside outside around next'.split(
    ' ',
  ),
)

const SYNONYMS: Record<string, string> = {
  mobile: 'phone',
  smartphone: 'phone',
  cellphone: 'phone',
  cell: 'phone',
  iphone: 'phone',
  galaxy: 'samsung',
  backpack: 'bag',
  rucksack: 'bag',
  schoolbag: 'bag',
  handbag: 'bag',
  purse: 'wallet',
  billfold: 'wallet',
  earbuds: 'earphones',
  earbud: 'earphones',
  airpods: 'earphones',
  headphones: 'earphones',
  notebook: 'notebook',
  macbook: 'laptop',
  computer: 'laptop',
  wristwatch: 'watch',
  bottle: 'bottle',
  flask: 'bottle',
  id: 'idcard',
  identity: 'idcard',
  card: 'card',
  grey: 'gray',
  library: 'library',
  lib: 'library',
  canteen: 'cafeteria',
  cafe: 'cafeteria',
  mess: 'cafeteria',
  classroom: 'class',
  lecture: 'class',
  hall: 'hall',
  ground: 'field',
  pitch: 'field',
  stadium: 'field',
  mall: 'shopping',
  market: 'shopping',
}

const COLORS = [
  'black',
  'white',
  'blue',
  'navy',
  'red',
  'green',
  'yellow',
  'brown',
  'silver',
  'gold',
  'gray',
  'pink',
  'purple',
  'orange',
  'teal',
  'beige',
]

function stem(word: string) {
  if (word.length > 4 && word.endsWith('es')) return word.slice(0, -2)
  if (word.length > 3 && word.endsWith('s')) return word.slice(0, -1)
  return word
}

export function tokenize(text = ''): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOPWORDS.has(w))
    .map((w) => SYNONYMS[w] ?? SYNONYMS[stem(w)] ?? stem(w))
}

function jaccard(a: string[], b: string[]) {
  const A = new Set(a)
  const B = new Set(b)
  if (!A.size || !B.size) return 0
  let inter = 0
  A.forEach((x) => B.has(x) && inter++)
  return inter / (A.size + B.size - inter)
}

/** Overlap coefficient — tolerant of one text being much longer than the other. */
function overlap(a: string[], b: string[]) {
  const A = new Set(a)
  const B = new Set(b)
  if (!A.size || !B.size) return 0
  let inter = 0
  A.forEach((x) => B.has(x) && inter++)
  return inter / Math.min(A.size, B.size)
}

function colorsIn(tokens: string[]) {
  return new Set(tokens.filter((t) => COLORS.includes(t)))
}

function shared(a: string[], b: string[]) {
  const B = new Set(b)
  return [...new Set(a)].filter((x) => B.has(x))
}

export function matchLabel(score: number): MatchLabel {
  if (score >= 90) return 'Very Strong Match'
  if (score >= 75) return 'Strong Match'
  if (score >= 50) return 'Possible Match'
  return 'Weak Match'
}

function daysBetween(a: string, b: string) {
  return (new Date(b).getTime() - new Date(a).getTime()) / 86_400_000
}

/**
 * Local, deterministic weighted-similarity matcher used in demo mode.
 * Reasons never quote private identifying details — they only state that they align.
 */
export function scoreMatch(lost: Item, found: Item): MatchResult {
  const reasons: string[] = []
  const differences: string[] = []

  const nameA = tokenize(lost.name)
  const nameB = tokenize(found.name)
  const nameScore = Math.max(jaccard(nameA, nameB), overlap(nameA, nameB) * 0.9)
  const sharedName = shared(nameA, nameB).filter((t) => !COLORS.includes(t))
  if (nameScore >= 0.5) reasons.push(`Item names are closely related (${sharedName.join(', ') || 'similar wording'})`)
  else if (nameScore < 0.2) differences.push('Item names describe different objects')

  const categoryScore = lost.category === found.category ? 1 : 0
  if (categoryScore) reasons.push(`Both reported under ${lost.category}`)
  else differences.push(`Different categories (${lost.category} vs ${found.category})`)

  const descA = tokenize(`${lost.name} ${lost.description}`)
  const descB = tokenize(`${found.name} ${found.description}`)
  const descScore = Math.min(1, overlap(descA, descB) * 0.7 + jaccard(descA, descB) * 0.6)
  if (descScore >= 0.45) reasons.push('Descriptions share many key details')

  const colorA = colorsIn(descA)
  const colorB = colorsIn(descB)
  let colorAdj = 0
  if (colorA.size && colorB.size) {
    const common = [...colorA].filter((c) => colorB.has(c))
    if (common.length) {
      colorAdj = 0.05
      reasons.push(`Same color mentioned (${common.join(', ')})`)
    } else {
      colorAdj = -0.15
      differences.push(`Colors differ (${[...colorA].join('/')} vs ${[...colorB].join('/')})`)
    }
  }

  let brandScore = 0.5
  const brandA = (lost.brand || '').trim().toLowerCase()
  const brandB = (found.brand || '').trim().toLowerCase()
  if (brandA && brandB) {
    const bt = overlap(tokenize(brandA), tokenize(brandB))
    brandScore = bt
    if (bt >= 0.5) reasons.push('Brand / model information matches')
    else differences.push('Brand or model information differs')
  } else if (brandA || brandB) {
    const known = brandA || brandB
    const otherText = tokenize(brandA ? `${found.name} ${found.description}` : `${lost.name} ${lost.description}`)
    if (overlap(tokenize(known), otherText) >= 0.5) {
      brandScore = 0.9
      reasons.push('Brand mentioned in the other report')
    }
  }

  const locA = tokenize(lost.location)
  const locB = tokenize(found.location)
  const locScore = Math.max(jaccard(locA, locB), overlap(locA, locB) * 0.85)
  if (locScore >= 0.5) reasons.push('Reported in the same general area')
  else if (locScore === 0) differences.push('Locations are in different areas')

  const gap = daysBetween(lost.date, found.date)
  let dateScore: number
  if (gap < -1) {
    dateScore = 0
    differences.push('Found date is before the reported loss date')
  } else {
    const g = Math.max(0, gap)
    dateScore = Math.max(0, 1 - g / 14)
    if (g <= 1) reasons.push(g < 0.5 ? 'Found on the same day it was lost' : 'Found within a day of the loss')
    else if (g <= 7) reasons.push(`Found ${Math.round(g)} days after the loss`)
    else differences.push(`${Math.round(g)} days between loss and find`)
  }

  const privScore = overlap(tokenize(lost.privateDetails), tokenize(found.privateDetails))
  if (privScore >= 0.3) reasons.push('Private identifying details align (hidden for privacy)')

  const raw =
    nameScore * 0.22 +
    categoryScore * 0.14 +
    descScore * 0.18 +
    brandScore * 0.1 +
    locScore * 0.14 +
    dateScore * 0.12 +
    Math.min(1, privScore * 1.4) * 0.1 +
    colorAdj

  const gated = categoryScore ? raw : raw * 0.6
  const score = Math.max(0, Math.min(100, Math.round(gated * 100 * 1.08)))

  return {
    lostId: lost.id,
    foundId: found.id,
    score,
    label: matchLabel(score),
    reasons,
    differences,
  }
}

export function findMatchesFor(item: Item, items: Item[], min = 0): MatchResult[] {
  const opposite = items.filter((i) => i.type !== item.type && i.status === 'open' && i.reporterId !== item.reporterId)
  return opposite
    .map((other) => (item.type === 'lost' ? scoreMatch(item, other) : scoreMatch(other, item)))
    .filter((m) => m.score >= min)
    .sort((a, b) => b.score - a.score)
}

export function allMatches(items: Item[], min = 50): MatchResult[] {
  const lost = items.filter((i) => i.type === 'lost' && i.status === 'open')
  const found = items.filter((i) => i.type === 'found' && i.status !== 'removed')
  const out: MatchResult[] = []
  for (const l of lost)
    for (const f of found) {
      if (l.reporterId === f.reporterId) continue
      const m = scoreMatch(l, f)
      if (m.score >= min) out.push(m)
    }
  return out.sort((a, b) => b.score - a.score)
}
