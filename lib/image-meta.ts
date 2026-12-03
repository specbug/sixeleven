import fs from "fs"
import path from "path"

// The real size of an image in public/, read from its header when the site is built, and
// whether it is animated. With the true proportions in the markup a figure holds its place
// before it loads, so nothing below it moves; an animated file is served as it is.

export type ImageMeta = { width: number; height: number; animated: boolean }

const cache = new Map<string, ImageMeta | null>()

function read(file: string): ImageMeta | null {
  const b = fs.readFileSync(file)
  const tag = (at: number, n: number) => b.toString("latin1", at, at + n)
  if (tag(1, 3) === "PNG") return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), animated: b.includes("acTL") && b.indexOf("acTL") < b.indexOf("IDAT") }
  if (tag(0, 3) === "GIF") return { width: b.readUInt16LE(6), height: b.readUInt16LE(8), animated: true }
  if (tag(0, 4) === "RIFF" && tag(8, 4) === "WEBP") {
    const kind = tag(12, 4)
    if (kind === "VP8X") return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3), animated: (b[20] & 0x02) !== 0 }
    if (kind === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff, animated: false }
    if (kind === "VP8L") {
      const bits = b.readUInt32LE(21)
      return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff), animated: false }
    }
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    // JPEG: walk the segments to the frame header
    let at = 2
    while (at + 9 < b.length) {
      if (b[at] !== 0xff) return null
      const marker = b[at + 1]
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc)
        return { width: b.readUInt16BE(at + 7), height: b.readUInt16BE(at + 5), animated: false }
      at += 2 + b.readUInt16BE(at + 2)
    }
  }
  return null
}

// `src` as a post writes it: a path from the site root ("/images/x.png"). Null for remote
// images, SVGs and anything unreadable.
export function imageMeta(src: string): ImageMeta | null {
  if (!src.startsWith("/") || src.startsWith("//")) return null
  if (cache.has(src)) return cache.get(src)!
  let meta: ImageMeta | null = null
  try {
    meta = read(path.join(process.cwd(), "public", decodeURIComponent(src)))
  } catch {
    meta = null
  }
  cache.set(src, meta)
  return meta
}
