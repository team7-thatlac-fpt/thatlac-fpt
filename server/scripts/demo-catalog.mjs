// The demo pictures. Every demo item gets one and takes its title from it, so the text never
// contradicts the photo. demo-photos/catalog.json ties each file to its title; licences are in
// demo-photos/CREDITS.md.
import { readFileSync } from 'node:fs'

const folder = new URL('./demo-photos/', import.meta.url)
const catalog = JSON.parse(readFileSync(new URL('catalog.json', folder), 'utf8'))

/** category -> [{ title, dataUrl }] */
export const gallery = Object.fromEntries(
  Object.entries(catalog).map(([category, photos]) => [
    category,
    photos.map(({ file, title }) => ({
      title,
      dataUrl: 'data:image/jpeg;base64,' + readFileSync(new URL(file, folder)).toString('base64'),
    })),
  ]),
)
