// A large, repeatable set of made-up demo data. Runs after seed.mjs, only when the demo
// accounts are enabled, and only once (marked by the first bulk account). Build the server first.
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { PrismaClient } from '@prisma/client'
import { hashAnswer } from '../dist/lib/answer.js'
import { hashPassword } from '../dist/lib/password.js'

if (!process.env.SEED_ADMIN_PASSWORD) {
  console.info('Bulk seed skipped: demo accounts are not enabled')
  process.exit(0)
}

const ITEMS = 240
const MEMBERS = 32
const REPORTS = 48
const MARKER = 'student01@thatlac.demo'

const prisma = new PrismaClient()
if (await prisma.user.findUnique({ where: { email: MARKER } })) {
  console.info('Bulk seed skipped: already present')
  await prisma.$disconnect()
  process.exit(0)
}

// A small fixed generator, so every deployment gets the same demo world.
let state = 20261202
const random = () => (state = (state * 48271) % 2147483647) / 2147483647
const pick = (list) => list[Math.floor(random() * list.length)]
const int = (min, max) => min + Math.floor(random() * (max - min + 1))

const DAY = 86_400_000
const daysAgo = (n) => new Date(Date.now() - n * DAY)
const date = (when) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(when)

const FAMILY = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Huỳnh', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ']
const GIVEN = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hà', 'Khoa', 'Lan', 'Minh', 'Nam', 'Oanh', 'Phúc', 'Quân', 'Thảo', 'Uyên', 'Vy']
const PLACES = ['Library, 1st floor', 'Library, 2nd floor', 'Canteen', 'Sports hall', 'Alpha building, room 101', 'Alpha building, lobby',
  'Beta building, room 304', 'Beta building, corridor', 'Gamma building, room 201', 'Delta building, lab 3', 'Motorbike parking lot',
  'Bus stop at the main gate', 'Dormitory A, common room', 'Dormitory B, laundry', 'Self-study area', 'Auditorium', 'Football field', 'Coffee corner']
const DESKS = ['Security office, Alpha building', 'Library counter', 'Parking guard booth', 'Student affairs office', 'Sports hall front desk', 'Dormitory reception']

// category -> [titles, [question, answer] pairs]. Answers cannot be read from a photo.
const CATALOG = {
  card: [['Student card with lanyard', 'Blue lanyard with card holder', 'Bus pass in a clear sleeve', 'Library card', 'Dormitory entry card'],
    [['What name is written on the back?', 'nam'], ['Which year is on the card?', '2024']]],
  wallet: [['Black leather wallet', 'Brown folding wallet', 'Small zip purse', 'Canvas coin pouch', 'Card holder wallet'],
    [['What picture is inside?', 'a cat'], ['How much small change was in the coin pocket?', '7000']]],
  electronics: [['Wireless earbuds with case', 'Phone charger and cable', 'Power bank', 'Scientific calculator', 'Wireless mouse', 'USB drive'],
    [['What sticker is on it?', 'star'], ['What is the device name shown when pairing?', 'sky']]],
  keys: [['Single key on a ring', 'Motorbike key with tag', 'Locker keys', 'Room keys with keychain'],
    [['Which locker or room does it open?', '27'], ['What is the brand of the motorbike?', 'honda']]],
  bottle: [['Steel water bottle', 'Plastic sports bottle', 'Thermos flask', 'Tumbler with lid'],
    [['What is written under the bottom?', 'gym'], ['What was inside the bottle?', 'green tea']]],
  clothing: [['Knitted sweater', 'Uniform jacket', 'Grey hoodie', 'Raincoat', 'Baseball cap', 'Scarf'],
    [['What was left in the pocket?', 'a bus ticket'], ['What size is on the inner label?', 'm']]],
  book: [['Lined notebook', 'Calculus textbook', 'Spiral sketchbook', 'English workbook', 'Planner with notes'],
    [['What is drawn on the first page?', 'a rocket'], ['Whose class code is on page one?', 'se1801']]],
  other: [['Folding umbrella', 'Pair of glasses in a case', 'Pencil case', 'Lunch box', 'Backpack with books'],
    [['What colour is the inside?', 'red'], ['What small thing is in the side pocket?', 'a coin']]],
}
const COLOURS = ['black', 'blue', 'grey', 'white', 'red', 'green', 'yellow', 'brown']

// Each photo carries its own title, so a picture never contradicts the text.
const PHOTO_TITLES = {
  card: ['Orange lanyard with a card holder', 'Grey printed lanyard', 'USB drive on a lanyard'],
  wallet: ['Black bifold wallet with notes', 'Textured black leather wallet'],
  electronics: ['White wireless earbuds with case', 'Earbuds in a white charging case', 'White earbuds, case open', 'Earbuds in a fabric case'],
  keys: ['Key on a ring with a metal tag', 'Single silver key', 'Silver key with a square head'],
  bottle: ['Black steel water bottle', 'Blue plastic sports bottle', 'Set of clear tumblers'],
  clothing: ['Knitted grey cardigan', 'Beige knitted sweater'],
  book: ['Lined notebook with a pencil', 'Spiral planner', 'Hardcover diary with pens', 'Squared-paper notebook'],
}
const readPhoto = (name) => {
  const file = new URL(`./demo-photos/${name}.jpg`, import.meta.url)
  return existsSync(file) ? 'data:image/jpeg;base64,' + readFileSync(file).toString('base64') : null
}
const gallery = Object.fromEntries(
  Object.entries(PHOTO_TITLES).map(([category, titles]) => [
    category,
    titles.map((title, i) => ({ title, dataUrl: readPhoto(`${category}-${i + 1}`) })).filter((p) => p.dataUrl),
  ]),
)

// Bulk accounts get a random password nobody knows: they exist only to own demo posts.
const unusable = hashPassword(randomBytes(24).toString('base64url'))
const members = await prisma.user.createManyAndReturn({
  data: Array.from({ length: MEMBERS }, (_, i) => ({
    name: `${pick(FAMILY)} ${pick(GIVEN)}`,
    email: `student${String(i + 1).padStart(2, '0')}@thatlac.demo`,
    passwordHash: unusable,
    createdAt: daysAgo(int(40, 120)),
  })),
})
const demo = await prisma.user.findUnique({ where: { email: 'member@thatlac.demo' } })

// Hashing is slow on purpose, so each distinct answer is hashed once.
const hashes = new Map()
const hashOf = (answer) => hashes.get(answer) ?? hashes.set(answer, hashAnswer(answer)).get(answer)

const categories = Object.keys(CATALOG)
const pictureFor = [] // same order as rows
const rows = Array.from({ length: ITEMS }, (_, i) => {
  const category = categories[i % categories.length]
  const [titles, questions] = CATALOG[category]
  const [question, answer] = pick(questions)
  const picture = gallery[category]?.length && random() < 0.8 ? pick(gallery[category]) : null
  pictureFor.push(picture)
  const age = int(0, 55)
  const returned = age > 3 && random() < 0.45
  const owner = i % 24 === 0 && demo ? demo : pick(members)
  return {
    title: picture ? picture.title : `${pick(titles)}, ${pick(COLOURS)}`,
    category,
    description: pick(['', '', 'Handed in by a student.', 'Found on a desk after class.', 'Left on a bench.', 'The guard keeps it in a labelled bag.']),
    foundLocation: pick(PLACES),
    foundDate: date(daysAgo(age)),
    keptAt: pick(DESKS),
    finderName: owner.name,
    finderContact: `finder${i}@example.com`,
    verificationQuestion: question,
    answerHash: hashOf(answer),
    status: returned ? 'returned' : 'open',
    createdAt: new Date(daysAgo(age).getTime() - int(0, 36_000_000)),
    returnedAt: returned ? daysAgo(int(0, age - 1)) : null,
    ownerId: owner.id,
  }
})

const items = []
for (let i = 0; i < rows.length; i += 60) {
  items.push(...(await prisma.foundItem.createManyAndReturn({ data: rows.slice(i, i + 60) })))
}

// createManyAndReturn keeps the input order, so index i of items is index i of rows.
const pictured = items.map((item, i) => ({ item, picture: pictureFor[i] })).filter((p) => p.picture)
for (let i = 0; i < pictured.length; i += 30) {
  await prisma.itemPhoto.createMany({
    data: pictured.slice(i, i + 30).map(({ item, picture }) => ({ foundItemId: item.id, dataUrl: picture.dataUrl })),
  })
}

const claims = []
for (const item of items) {
  const wrong = random() < 0.4 ? int(1, 3) : 0
  for (let n = 0; n < wrong; n++) {
    claims.push({ foundItemId: item.id, claimantName: pick(GIVEN), claimantContact: `guess${item.id}-${n}@example.com`, success: false,
      createdAt: new Date(item.createdAt.getTime() + int(1, 40) * 3_600_000) })
  }
  if (item.status === 'returned') {
    claims.push({ foundItemId: item.id, claimantName: pick(GIVEN), claimantContact: `owner${item.id}@example.com`, success: true,
      createdAt: item.returnedAt, handedOverAt: item.returnedAt })
  }
}
await prisma.claimAttempt.createMany({ data: claims.map((c) => ({ ...c, createdAt: c.createdAt > new Date() ? new Date() : c.createdAt })) })

await prisma.lostReport.createMany({
  data: Array.from({ length: REPORTS }, (_, i) => {
    const category = pick(categories)
    const age = int(1, 30)
    return {
      title: `Lost: ${pick(CATALOG[category][0]).toLowerCase()}`,
      category,
      lostLocation: pick(PLACES),
      lostDate: date(daysAgo(age)),
      createdAt: daysAgo(age),
      ownerId: i % 12 === 0 && demo ? demo.id : pick(members).id,
    }
  }),
})

await prisma.itemFlag.createMany({
  data: ['The question gives the answer away', 'Same item posted twice', 'Contact does not answer', 'Photo shows a name', 'Looks like a joke post', 'Wrong category']
    .map((reason) => ({ foundItemId: pick(items).id, reason })),
})

console.info(`Bulk seed: ${MEMBERS} members, ${items.length} items (${pictured.length} with photos), ${claims.length} claim attempts, ${REPORTS} lost reports`)
await prisma.$disconnect()
