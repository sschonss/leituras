import sharp from 'sharp'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const publicDir = join(__dirname, '..', 'public')
const svg = readFileSync(join(publicDir, 'favicon.svg'))

const sizes = [
  { name: 'pwa-192x192.png', size: 192 },
  { name: 'pwa-512x512.png', size: 512 },
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'pwa-512x512-maskable.png', size: 512, maskable: true },
]

for (const { name, size, maskable } of sizes) {
  let input = sharp(svg).resize(size, size)
  if (maskable) {
    input = sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: { r: 79, g: 70, b: 229, alpha: 1 },
      },
    }).composite([
      {
        input: await sharp(svg).resize(Math.round(size * 0.72)).png().toBuffer(),
        gravity: 'centre',
      },
    ])
  }
  await input.png().toFile(join(publicDir, name))
}