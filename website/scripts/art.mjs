// [Sprint 82 A5] The painted broadcast's pictures, checked before every build: every touchline coach (C0 to C3) in
// every mood is in public/characters/, a transparent WebP of 340x442 (the size tools/art/cutout.py writes, so a new
// one drops in where the old one was), and light enough for the match (under 60 KB). A missing or wrong one stops the
// build and says which.
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const DIR = new URL('../public/characters/', import.meta.url).pathname
const LOOKS = ['c0', 'c1', 'c2', 'c3']
const MOODS = ['idle', 'joy', 'cheer', 'sad', 'angry', 'worried', 'think', 'surprise', 'sleep']
const W = 340,
  H = 442,
  MAX = 60 * 1024

/** A WebP's size and whether it has alpha, from its VP8X header (what a transparent WebP carries). */
export function webp(buf) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null
  if (buf.toString('ascii', 12, 16) !== 'VP8X') return { alpha: false }
  return { alpha: (buf[20] & 0x10) !== 0, w: buf.readUIntLE(24, 3) + 1, h: buf.readUIntLE(27, 3) + 1 }
}

const bad = []
for (const look of LOOKS)
  for (const mood of MOODS) {
    const name = `${look}-${mood}.webp`,
      file = join(DIR, name)
    let buf
    try {
      buf = readFileSync(file)
    } catch {
      bad.push(`${name}: missing`)
      continue
    }
    const i = webp(buf)
    if (!i) bad.push(`${name}: not a WebP`)
    else if (!i.alpha) bad.push(`${name}: not transparent`)
    else if (i.w !== W || i.h !== H) bad.push(`${name}: ${i.w}x${i.h}, not ${W}x${H}`)
    const kb = statSync(file).size
    if (kb > MAX) bad.push(`${name}: ${Math.round(kb / 1024)} KB, over ${MAX / 1024} KB`)
  }

if (bad.length) {
  console.error('art: the touchline coaches (tools/art/cutout.py makes them):\n  ' + bad.join('\n  '))
  process.exit(1)
}
console.log(`art: ${LOOKS.length * MOODS.length} coaches, ${W}x${H}, transparent, under ${MAX / 1024} KB`)
