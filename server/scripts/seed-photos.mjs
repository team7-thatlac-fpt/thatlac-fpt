// Gives a picture to every bulk demo item that has none (older deployments seeded 20% of the items,
// and a whole category, without one). Safe to run again: it only touches items without a photo.
// Only items made by seed-bulk.mjs are touched (their finder contact is finder<N>@example.com);
// items posted through the site are never renamed. Build the server first. Needs the demo accounts enabled.
import { PrismaClient } from '@prisma/client'
import { gallery } from './demo-catalog.mjs'

if (!process.env.SEED_ADMIN_PASSWORD) {
  console.info('Photo repair skipped: demo accounts are not enabled')
  process.exit(0)
}

const prisma = new PrismaClient()
const candidates = await prisma.foundItem.findMany({
  where: { photo: { is: null }, finderContact: { startsWith: 'finder', endsWith: '@example.com' } },
  select: { id: true, category: true, finderContact: true },
  orderBy: { id: 'asc' },
})
const bulk = candidates.filter((item) => /^finder\d+@example\.com$/.test(item.finderContact))

// The picture is chosen from the item's category, spread out by its position, so the shelf stays varied.
const used = new Map()
let repaired = 0
for (const item of bulk) {
  const photos = gallery[item.category]
  if (!photos?.length) continue
  const turn = used.get(item.category) ?? 0
  used.set(item.category, turn + 1)
  const picture = photos[turn % photos.length]
  await prisma.$transaction([
    prisma.itemPhoto.create({ data: { foundItemId: item.id, dataUrl: picture.dataUrl } }),
    prisma.foundItem.update({ where: { id: item.id }, data: { title: picture.title } }),
  ])
  repaired++
}
console.info(`Photo repair: ${repaired} demo items got a picture (${bulk.length} candidates)`)
await prisma.$disconnect()
