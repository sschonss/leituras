import sharp from 'sharp'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const publicDir = join(root, 'public')
const docsDir = join(root, 'docs')
const svg = readFileSync(join(publicDir, 'favicon.svg'))

const sizes = [
  { label: '1024', px: 1024, display: 256 },
  { label: '180', px: 180, display: 180 },
  { label: '64', px: 64, display: 64 },
  { label: '32', px: 32, display: 32 },
]

async function renderIcon(px) {
  return sharp(svg).resize(px, px).png().toBuffer()
}

const icons = await Promise.all(
  sizes.map(async (s) => ({
    ...s,
    buf: await renderIcon(s.px),
  })),
)

const pad = 48
const gap = 40
const labelH = 36
const rowW =
  pad * 2 +
  icons.reduce((sum, s, i) => sum + s.display + (i < icons.length - 1 ? gap : 0), 0)
const rowH = pad + labelH + Math.max(...icons.map((s) => s.display)) + pad
const width = rowW
const height = rowH * 2 + gap

const composites = []

let x = pad
const rows = [
  { bg: { r: 244, g: 244, b: 245, alpha: 1 }, y: 0 },
  { bg: { r: 24, g: 24, b: 27, alpha: 1 }, y: rowH + gap },
]

for (const row of rows) {
  x = pad
  const iconY = row.y + pad + labelH
  for (const icon of icons) {
    const scaled = await sharp(icon.buf)
      .resize(icon.display, icon.display)
      .png()
      .toBuffer()
    composites.push({ input: scaled, left: x, top: iconY })
    const labelSvg = `<svg width="${icon.display}" height="${labelH}" xmlns="http://www.w3.org/2000/svg">
      <text x="50%" y="26" text-anchor="middle" font-family="system-ui,sans-serif" font-size="20" font-weight="600" fill="${row.bg.r > 100 ? '#52525b' : '#a1a1aa'}">${icon.label}px</text>
    </svg>`
    composites.push({
      input: Buffer.from(labelSvg),
      left: x,
      top: row.y + pad,
    })
    x += icon.display + gap
  }
}

await sharp({
  create: {
    width,
    height,
    channels: 4,
    background: { r: 255, g: 255, b: 255, alpha: 1 },
  },
})
  .composite([
    {
      input: await sharp({
        create: {
          width,
          height: rowH,
          channels: 4,
          background: rows[0].bg,
        },
      })
        .png()
        .toBuffer(),
      top: 0,
      left: 0,
    },
    {
      input: await sharp({
        create: {
          width,
          height: rowH,
          channels: 4,
          background: rows[1].bg,
        },
      })
        .png()
        .toBuffer(),
      top: rowH + gap,
      left: 0,
    },
    ...composites,
  ])
  .png()
  .toFile(join(docsDir, 'icon-preview.png'))