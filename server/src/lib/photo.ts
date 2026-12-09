const jpegHeader = Buffer.from([0xff, 0xd8, 0xff])
const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

export function decodePhoto(value: string) {
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value)
  if (!match) return null

  const bytes = Buffer.from(match[2], 'base64')
  switch (match[1]) {
    case 'jpeg':
      return bytes.subarray(0, jpegHeader.length).equals(jpegHeader) ? { bytes, contentType: 'image/jpeg' } : null
    case 'png':
      return bytes.subarray(0, pngHeader.length).equals(pngHeader) ? { bytes, contentType: 'image/png' } : null
    case 'webp':
      return bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
        ? { bytes, contentType: 'image/webp' }
        : null
    default:
      return null
  }
}
