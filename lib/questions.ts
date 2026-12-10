import { tokenize } from './matching'
import type { Item } from './types'

const BY_KIND: Record<string, string[]> = {
  phone: [
    'What is the exact brand and model of the phone?',
    'Describe the lock-screen wallpaper or the case design.',
    'Is there any damage, crack, or distinctive mark? Where is it?',
    'Were any accessories, cards, or stickers attached to it?',
  ],
  laptop: [
    'What brand and model is the laptop?',
    'Describe any stickers, marks, or damage on the lid or body.',
    'What was the user account name shown on the login screen?',
    'Was it in a sleeve or bag? Describe it.',
  ],
  earphones: [
    'What brand and model are the earbuds?',
    'Describe the charging case — any marks, engraving, or cover?',
    'Is anything distinctive about the ear tips or the case?',
  ],
  wallet: [
    'What color and material is the wallet?',
    'Describe its internal compartments.',
    'Name one item that was inside (without full card numbers).',
    'Does it have a distinctive mark, tear, or logo?',
  ],
  bag: [
    'What is the approximate size and number of compartments?',
    'Describe its color, pattern, and design.',
    'Identify one unique feature (keychain, patch, damage, name tag).',
    'Name two items that were inside.',
  ],
  watch: [
    'What brand is the watch and what type of strap does it have?',
    'Describe the dial (color, numbers, features).',
    'Is there any engraving, scratch, or distinctive mark?',
  ],
  idcard: [
    'What type of document or card is it?',
    'Which institution or authority issued it?',
    'Describe its general appearance (color, holder, lanyard).',
  ],
  bottle: [
    'What color and material is the bottle?',
    'Describe any stickers, dents, or engravings.',
    'What kind of lid or cap does it have?',
  ],
  notebook: [
    'What color is the cover and how is it bound?',
    'Which subject or topic are the notes about?',
    'Is there anything written or stuck on the front cover?',
  ],
}

const BY_CATEGORY: Record<string, string> = {
  Electronics: 'phone',
  Bags: 'bag',
  Documents: 'idcard',
  Books: 'notebook',
}

const GENERIC = [
  'Describe the item in your own words, including color and size.',
  'Can you identify a distinctive feature that is not shown in the public photo?',
  'When and where exactly did you last have it?',
]

/** Demo-mode question templates — never embed the found item's private details. */
export function generateQuestions(found: Item): string[] {
  const tokens = tokenize(`${found.name} ${found.description}`)
  const kind = Object.keys(BY_KIND).find((k) => tokens.includes(k)) ?? BY_CATEGORY[found.category]
  const base = kind ? BY_KIND[kind] : []
  const questions = [...base]
  if (questions.length < 4) questions.push(...GENERIC.slice(0, 4 - questions.length))
  questions.push('When and where exactly did you last have it?')
  return [...new Set(questions)].slice(0, 5)
}
