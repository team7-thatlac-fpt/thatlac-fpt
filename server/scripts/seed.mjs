// Demo data. Runs only when SEED_ADMIN_PASSWORD and SEED_MEMBER_PASSWORD are set,
// and does nothing if the demo admin already exists. Build the server first.
import { readFileSync } from 'node:fs'
import { PrismaClient } from '@prisma/client'
import { hashAnswer } from '../dist/lib/answer.js'
import { hashPassword } from '../dist/lib/password.js'

const { SEED_ADMIN_PASSWORD: adminPassword, SEED_MEMBER_PASSWORD: memberPassword } = process.env

if (!adminPassword || !memberPassword) {
  console.info('Seed skipped: SEED_ADMIN_PASSWORD / SEED_MEMBER_PASSWORD not set')
  process.exit(0)
}

const prisma = new PrismaClient()
// Freely licensed pictures, see demo-photos/CREDITS.md
const photoFor = (category) =>
  'data:image/jpeg;base64,' + readFileSync(new URL(`./demo-photos/${category}.jpg`, import.meta.url)).toString('base64')
const daysAgo = (n) => new Date(Date.now() - n * 86_400_000)
const date = (n) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(daysAgo(n))

if (await prisma.user.findUnique({ where: { email: 'admin@thatlac.demo' } })) {
  console.info('Seed skipped: demo data already present')
} else {
  await prisma.user.create({
    data: { name: 'Security office', email: 'admin@thatlac.demo', passwordHash: hashPassword(adminPassword), role: 'admin' },
  })
  const member = await prisma.user.create({
    data: { name: 'Demo Finder', email: 'member@thatlac.demo', passwordHash: hashPassword(memberPassword) },
  })

  // All people, phone numbers and e-mail addresses below are made up.
  const items = [
    ['Orange lanyard with a card holder', 'card', 'Library, 2nd floor', 'Security office, Alpha building', 'Whose name is on the card that was inside?', 'Nam', 1, 'open'],
    ['Black textured leather wallet', 'wallet', 'Canteen, ground floor', 'Security office, Alpha building', 'What picture is inside the wallet?', 'a cat', 2, 'open'],
    ['White wireless earbuds', 'electronics', 'Room 304, Beta building', 'With the finder', 'What sticker is on the case?', 'star', 3, 'open'],
    ['Silver key with a round metal tag', 'keys', 'Motorbike parking lot', 'Parking guard booth', 'Which locker number does this key open?', '27', 5, 'open'],
    ['Black water bottle with a sticker', 'bottle', 'Sports hall', 'Sports hall front desk', 'What is written under the bottom of the bottle?', 'gym', 8, 'returned'],
    ['Knitted grey cardigan', 'clothing', 'Room 201, Gamma building', 'Student affairs office', 'What was left in the pocket?', 'a bus ticket', 12, 'open'],
    ['Lined notebook with a yellow pencil', 'book', 'Self-study area', 'Library counter', 'What is drawn on the first page?', 'a rocket', 16, 'returned'],
  ]
  for (const [title, category, foundLocation, keptAt, question, answer, age, status] of items) {
    await prisma.foundItem.create({
      data: {
        title,
        category,
        foundLocation,
        keptAt,
        foundDate: date(age),
        finderName: member.name,
        finderContact: 'demo.finder@example.com',
        verificationQuestion: question,
        answerHash: hashAnswer(answer),
        status,
        createdAt: daysAgo(age),
        returnedAt: status === 'returned' ? daysAgo(Math.max(0, age - 3)) : null,
        ownerId: member.id,
        photo: { create: { dataUrl: photoFor(category) } },
      },
    })
  }
  await prisma.lostReport.create({
    data: { title: 'My student card', category: 'card', lostLocation: 'Around the library', lostDate: date(2), ownerId: member.id },
  })
  console.info(`Seeded ${items.length} demo items, 1 lost report, 1 admin and 1 member`)
}
await prisma.$disconnect()
