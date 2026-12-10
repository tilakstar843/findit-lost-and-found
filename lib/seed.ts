import { demoHash } from './format'
import { generateQuestions } from './questions'
import type { AppState, Claim, Item, User } from './types'

export const STATE_VERSION = 1

function daysAgo(n: number) {
  const d = new Date(Date.now() - n * 86_400_000)
  return d.toISOString().slice(0, 10)
}
function isoAgo(days: number, hours = 0) {
  return new Date(Date.now() - days * 86_400_000 - hours * 3_600_000).toISOString()
}

const prefs = { matches: true, claims: true, email: false }

export const DEMO_ACCOUNTS = {
  user: { email: 'aisha@findit.demo', password: 'demo123' },
  admin: { email: 'admin@findit.demo', password: 'admin123' },
}

function seedUsers(): User[] {
  return [
    { id: 'u_admin', name: 'Morgan Lee', email: DEMO_ACCOUNTS.admin.email, passwordHash: demoHash(DEMO_ACCOUNTS.admin.password), role: 'admin', createdAt: isoAgo(120), prefs },
    { id: 'u_aisha', name: 'Aisha Khan', email: DEMO_ACCOUNTS.user.email, passwordHash: demoHash(DEMO_ACCOUNTS.user.password), role: 'user', createdAt: isoAgo(60), prefs },
    { id: 'u_rahul', name: 'Rahul Mehta', email: 'rahul@findit.demo', passwordHash: demoHash('demo123'), role: 'user', createdAt: isoAgo(45), prefs },
    { id: 'u_priya', name: 'Priya Nair', email: 'priya@findit.demo', passwordHash: demoHash('demo123'), role: 'user', createdAt: isoAgo(40), prefs },
    { id: 'u_daniel', name: 'Daniel Osei', email: 'daniel@findit.demo', passwordHash: demoHash('demo123'), role: 'user', createdAt: isoAgo(30), prefs },
  ]
}

function seedItems(): Item[] {
  const base = { status: 'open' as const }
  return [
    {
      ...base, id: 'i_phone_lost', type: 'lost', name: 'Black Samsung Smartphone', category: 'Electronics',
      description: 'Black Samsung Galaxy phone in a clear case. Left it on a study table on the second floor.',
      image: '/items/samsung-phone-lost.png', location: 'Central College Library', exactLocation: '2nd floor, table near window row C',
      date: daysAgo(2), time: '15:30', brand: 'Samsung Galaxy S24', privateDetails: 'cracked top left corner, wallpaper of a golden retriever, metro card tucked in case',
      contact: 'aisha@findit.demo', reporterId: 'u_aisha', createdAt: isoAgo(2, 2),
    },
    {
      ...base, id: 'i_phone_found', type: 'found', name: 'Samsung Black Mobile Phone', category: 'Electronics',
      description: 'Black Samsung mobile phone with a transparent case found on the steps outside the library. Screen is locked.',
      image: '/items/samsung-phone-found.png', location: 'Central College Library entrance', exactLocation: 'Main entrance steps, east side',
      date: daysAgo(2), time: '17:10', brand: 'Samsung', privateDetails: 'crack on corner, dog wallpaper, transit card inside case',
      contact: 'rahul@findit.demo', reporterId: 'u_rahul', createdAt: isoAgo(2, 0),
    },
    {
      ...base, id: 'i_bag_lost', type: 'lost', name: 'Blue School Backpack', category: 'Bags',
      description: 'Navy blue backpack with grey zippers and two front pockets. Left it on the bus seat.',
      image: '/items/blue-backpack.png', location: 'City Bus Route 12', exactLocation: 'Back row, near the rear door',
      date: daysAgo(4), time: '08:15', brand: 'Wildcraft', privateDetails: 'math textbook, red pencil pouch, name tag inside top flap',
      contact: '+1 555 210 4821', reporterId: 'u_priya', createdAt: isoAgo(4, 1),
    },
    {
      ...base, id: 'i_bag_found', type: 'found', name: 'Blue Backpack', category: 'Bags',
      description: 'Blue backpack with grey zippers left on a city bus. Handed to me at the depot.',
      location: 'Route 12 Bus Depot', exactLocation: 'Depot office counter',
      date: daysAgo(3), time: '18:00', brand: '', privateDetails: 'contains textbook and pencil pouch, tag inside flap',
      contact: 'daniel@findit.demo', reporterId: 'u_daniel', createdAt: isoAgo(3, 3),
    },
    {
      ...base, id: 'i_wallet_found', type: 'found', name: 'Brown Leather Wallet', category: 'Accessories',
      description: 'Brown leather bifold wallet found on a bench in the shopping area food court.',
      image: '/items/brown-wallet.png', location: 'Riverside Shopping Area', exactLocation: 'Food court bench near escalator',
      date: daysAgo(5), time: '13:40', brand: '', privateDetails: 'library card inside, initials R.M. stamped inside, coin pocket with zipper',
      contact: 'daniel@findit.demo', reporterId: 'u_daniel', createdAt: isoAgo(5, 1),
    },
    {
      ...base, id: 'i_wallet_lost', type: 'lost', name: 'Brown Wallet', category: 'Accessories',
      description: 'Brown leather wallet, bifold. Probably dropped while shopping.',
      location: 'Riverside Shopping Area', exactLocation: 'Somewhere between the bookstore and food court',
      date: daysAgo(5), time: '13:00', brand: '', privateDetails: 'initials R.M. stamped inside, library card, zipper coin pocket',
      contact: 'rahul@findit.demo', reporterId: 'u_rahul', createdAt: isoAgo(5, 0),
    },
    {
      ...base, id: 'i_laptop_lost', type: 'lost', name: 'Silver Laptop', category: 'Electronics',
      description: 'Silver 13-inch laptop with a few stickers on the lid. Forgot it after the afternoon lecture.',
      image: '/items/silver-laptop.png', location: 'Science Block Classroom', exactLocation: 'Room S-204, last row',
      date: daysAgo(6), time: '16:00', brand: 'Dell XPS 13', privateDetails: 'NASA sticker and a cactus sticker on lid, login name Priya',
      contact: 'priya@findit.demo', reporterId: 'u_priya', createdAt: isoAgo(6, 0),
    },
    {
      ...base, id: 'i_earbuds_found', type: 'found', name: 'White Wireless Earbuds', category: 'Electronics',
      description: 'White wireless earbuds in a charging case, left on a cafeteria table.',
      image: '/items/white-earbuds.png', location: 'Main Cafeteria', exactLocation: 'Table 14 by the drinks counter',
      date: daysAgo(1), time: '12:20', brand: 'Apple AirPods', privateDetails: 'small scratch on case lid, engraved letter A',
      contact: 'rahul@findit.demo', reporterId: 'u_rahul', createdAt: isoAgo(1, 4),
    },
    {
      ...base, id: 'i_id_lost', type: 'lost', name: 'Student ID Card', category: 'Documents',
      description: 'University student ID card on a blue lanyard. Lost somewhere on campus.',
      image: '/items/student-id.png', location: 'North Campus Lawn', exactLocation: 'Between the lawn and the gym',
      date: daysAgo(3), time: '10:00', brand: '', privateDetails: 'issued by Westbrook University, blue lanyard with keychain',
      contact: 'aisha@findit.demo', reporterId: 'u_aisha', createdAt: isoAgo(3, 0),
    },
    {
      id: 'i_bottle_found', type: 'found', name: 'Teal Water Bottle', category: 'Other', status: 'recovered',
      description: 'Teal stainless steel water bottle found next to the running track.',
      image: '/items/water-bottle.png', location: 'Sports Ground', exactLocation: 'Bleachers, south end',
      date: daysAgo(9), time: '18:30', brand: 'Hydro Flask', privateDetails: 'dent near bottom, band sticker',
      contact: 'aisha@findit.demo', reporterId: 'u_aisha', createdAt: isoAgo(9, 0),
    },
    {
      ...base, id: 'i_watch_lost', type: 'lost', name: 'Black Wristwatch', category: 'Jewelry',
      description: 'Black analog wristwatch with a leather strap. Strap buckle is loose.',
      image: '/items/black-watch.png', location: 'Greenwood Park', exactLocation: 'Bench near the fountain',
      date: daysAgo(7), time: '19:00', brand: 'Fossil', privateDetails: 'engraving on back: "For D, 2022"',
      contact: 'daniel@findit.demo', reporterId: 'u_daniel', createdAt: isoAgo(7, 0),
    },
    {
      ...base, id: 'i_notebook_found', type: 'found', name: 'Green Spiral Notebook', category: 'Books',
      description: 'Green spiral notebook with lecture notes, found under a desk in a college classroom.',
      image: '/items/notebook.png', location: 'Science Block Classroom', exactLocation: 'Room S-110',
      date: daysAgo(1), time: '11:00', brand: '', privateDetails: 'organic chemistry notes, doodle of a rocket on back cover',
      contact: 'priya@findit.demo', reporterId: 'u_priya', createdAt: isoAgo(1, 1),
    },
  ]
}

function seedClaims(items: Item[]): Claim[] {
  const wallet = items.find((i) => i.id === 'i_wallet_found')!
  const bottle = items.find((i) => i.id === 'i_bottle_found')!
  const walletQ = generateQuestions(wallet)
  const bottleQ = generateQuestions(bottle)
  return [
    {
      id: 'c_wallet', foundItemId: wallet.id, lostItemId: 'i_wallet_lost', claimantId: 'u_rahul',
      questions: walletQ,
      answers: ['Brown leather', 'Two card slots, a note section and a zipped coin pocket', 'My college library card', 'My initials R.M. are stamped inside', 'Riverside food court around 1pm'],
      message: 'I think this is my wallet — I was at the food court that afternoon.',
      status: 'under_review', createdAt: isoAgo(4, 5), messages: [],
      history: [
        { status: 'pending', at: isoAgo(4, 5), byId: 'u_rahul' },
        { status: 'under_review', at: isoAgo(3, 2), byId: 'u_admin', note: 'Reviewing verification answers.' },
      ],
    },
    {
      id: 'c_bottle', foundItemId: bottle.id, claimantId: 'u_priya',
      questions: bottleQ,
      answers: ['Teal, stainless steel', 'A band sticker and a dent at the bottom', 'Flip straw lid', 'Sports ground, evening practice'],
      message: 'Left it after evening practice.',
      status: 'recovered', createdAt: isoAgo(8, 4),
      messages: [
        { id: 'm1', authorId: 'u_aisha', text: 'I can hand it over at the sports office at 5pm tomorrow.', at: isoAgo(7, 3) },
        { id: 'm2', authorId: 'u_priya', text: 'Perfect, see you there. Thank you!', at: isoAgo(7, 2) },
      ],
      history: [
        { status: 'pending', at: isoAgo(8, 4), byId: 'u_priya' },
        { status: 'under_review', at: isoAgo(8, 1), byId: 'u_admin' },
        { status: 'approved', at: isoAgo(7, 5), byId: 'u_admin', note: 'Answers match the finder notes.' },
        { status: 'recovered', at: isoAgo(6, 2), byId: 'u_admin', note: 'Handed over at sports office.' },
      ],
    },
  ]
}

export function createSeedState(): AppState {
  const items = seedItems()
  return {
    version: STATE_VERSION,
    users: seedUsers(),
    items,
    claims: seedClaims(items),
    notifications: [
      { id: 'n1', userId: 'u_aisha', type: 'match', title: 'Potential match found', body: 'A found "Samsung Black Mobile Phone" looks like your lost smartphone.', href: '/items/i_phone_lost', read: false, createdAt: isoAgo(2, 0) },
      { id: 'n2', userId: 'u_aisha', type: 'recovered', title: 'Item successfully recovered', body: 'The teal water bottle you found was returned to its owner. Thank you!', href: '/claims/c_bottle', read: true, createdAt: isoAgo(6, 2) },
      { id: 'n3', userId: 'u_admin', type: 'claim_received', title: 'New claim received', body: 'Rahul Mehta claimed "Brown Leather Wallet".', href: '/claims/c_wallet', read: false, createdAt: isoAgo(4, 5) },
      { id: 'n4', userId: 'u_rahul', type: 'status', title: 'Claim under review', body: 'Your claim for "Brown Leather Wallet" is now under review.', href: '/claims/c_wallet', read: false, createdAt: isoAgo(3, 2) },
      { id: 'n5', userId: 'u_priya', type: 'match', title: 'Potential match found', body: 'A found "Blue Backpack" looks like your lost backpack.', href: '/items/i_bag_lost', read: false, createdAt: isoAgo(3, 3) },
    ],
    flags: [
      { id: 'f1', itemId: 'i_notebook_found', reporterId: 'u_daniel', reason: 'inappropriate', note: 'Please check the photo — it may show personal notes.', createdAt: isoAgo(0, 6), resolved: false },
    ],
    sessionUserId: null,
    favorites: {},
    recentlyViewed: {},
  }
}
