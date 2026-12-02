// Demo data. Runs only when SEED_ADMIN_PASSWORD and SEED_MEMBER_PASSWORD are set,
// and does nothing if the demo admin already exists. Build the server first.
import { PrismaClient } from '@prisma/client'
import { hashAnswer } from '../dist/lib/answer.js'
import { hashPassword } from '../dist/lib/password.js'

const { SEED_ADMIN_PASSWORD: adminPassword, SEED_MEMBER_PASSWORD: memberPassword } = process.env

if (!adminPassword || !memberPassword) {
  console.info('Seed skipped: SEED_ADMIN_PASSWORD / SEED_MEMBER_PASSWORD not set')
  process.exit(0)
}

const prisma = new PrismaClient()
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
    ['Student card with an orange lanyard', 'card', 'Library, 2nd floor', 'Security office, Alpha building', 'What is printed on the lanyard?', 'FPT Edu', 1, 'open'],
    ['Black leather wallet', 'wallet', 'Canteen, ground floor', 'Security office, Alpha building', 'What picture is inside the wallet?', 'a cat', 2, 'open'],
    ['White wireless earbuds', 'electronics', 'Room 304, Beta building', 'With the finder', 'What sticker is on the case?', 'star', 3, 'open'],
    ['Bunch of keys with a bear keychain', 'keys', 'Motorbike parking lot', 'Parking guard booth', 'How many keys are on the ring?', '3', 5, 'open'],
    ['Blue steel water bottle', 'bottle', 'Sports hall', 'Sports hall front desk', 'Which name tag colour is on the cap?', 'yellow', 8, 'returned'],
    ['Grey hoodie', 'clothing', 'Room 201, Gamma building', 'Student affairs office', 'What is in the front pocket?', 'a bus ticket', 12, 'returned'],
    ['Calculus notebook', 'book', 'Self-study area', 'Library counter', 'What is drawn on the first page?', 'a rocket', 16, 'open'],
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
      },
    })
  }
  await prisma.lostReport.create({
    data: { title: 'My student card', category: 'card', lostLocation: 'Around the library', lostDate: date(2), ownerId: member.id },
  })
  console.info(`Seeded ${items.length} demo items, 1 lost report, 1 admin and 1 member`)
}
await prisma.$disconnect()
