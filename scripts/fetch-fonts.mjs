// Fetches the fonts that may not be republished, before a build or a dev run: the body
// face, Fern Text (DJR), and the drop cap, Mediaeval Caps (Dieter Steffmann).
//   node scripts/fetch-fonts.mjs
//
// Fern is a commercial font, and Mediaeval Caps is free to use but not to republish or
// alter, so neither is in this repository. They live in a private Cloudflare R2 bucket;
// this script downloads them into fonts-private/ (ignored by git) and writes
// lib/fern-font.generated.ts, which lib/fonts.ts re-exports. Next.js then serves the
// files from the site itself, with the other assets, as Fern's licence asks.
//
// It needs four environment variables (set them in Vercel, or in .env.local):
//   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and optionally R2_BUCKET
//   (default "sixeleven-fonts").
// Without them, or if a download fails, the site still builds: the generated module
// exports Source Serif 4 (OFL, in public/fonts) in Fern's place, scaled to Fern's x-height,
// and a post opens without a drop cap if Mediaeval Caps (MediaevalCaps.ttf, the file as
// its author distributes it) is missing.
import { createHash, createHmac } from "node:crypto"
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const DIR = join(root, "fonts-private")
const OUT = join(root, "lib", "fern-font.generated.ts")
const FILES = [
  { file: "FernText-Regular.woff2", weight: "400", style: "normal" },
  { file: "FernText-Italic.woff2", weight: "400", style: "italic" },
  { file: "FernText-Bold.woff2", weight: "700", style: "normal" },
  { file: "FernText-BoldItalic.woff2", weight: "700", style: "italic" },
]
const CAPS = [{ file: "MediaevalCaps.ttf" }]

// .env.local, for a local run (Next.js loads it for the app, not for this script)
function loadEnvFile() {
  const path = join(root, ".env.local")
  if (!existsSync(path)) return
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "")
  }
}

const sha256 = (data) => createHash("sha256").update(data).digest("hex")
const hmac = (key, data) => createHmac("sha256", key).update(data).digest()

// AWS Signature Version 4 for a GET with an empty body: R2 speaks the S3 API
export function signGet({ host, path, region, accessKeyId, secretAccessKey, now = new Date(), extraHeaders = {} }) {
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "")
  const date = amzDate.slice(0, 8)
  const payloadHash = sha256("")
  const headers = { host, "x-amz-content-sha256": payloadHash, "x-amz-date": amzDate, ...extraHeaders }
  const names = Object.keys(headers).map((h) => h.toLowerCase()).sort()
  const lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v).trim()]))
  const canonical = ["GET", path, "", names.map((n) => `${n}:${lower[n]}\n`).join(""), names.join(";"), payloadHash].join("\n")
  const scope = `${date}/${region}/s3/aws4_request`
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonical)].join("\n")
  const key = hmac(hmac(hmac(hmac(`AWS4${secretAccessKey}`, date), region), "s3"), "aws4_request")
  const signature = createHmac("sha256", key).update(toSign).digest("hex")
  return {
    ...lower,
    authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${names.join(";")}, Signature=${signature}`,
  }
}

const isWoff2 = (buf) => buf.length > 1000 && buf.subarray(0, 4).toString("latin1") === "wOF2"
const isTtf = (buf) => buf.length > 1000 && buf.readUInt32BE(0) === 0x00010000
const present = (files) => files.every(({ file }) => existsSync(join(DIR, file)) && statSync(join(DIR, file)).size > 1000)

async function download(files, valid, kind) {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = process.env
  const bucket = process.env.R2_BUCKET || "sixeleven-fonts"
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) return "no R2 credentials in the environment"
  const host = `${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`
  const got = []
  for (const { file } of files) {
    const path = `/${bucket}/${file}`
    const headers = signGet({ host, path, region: "auto", accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY })
    delete headers.host
    const res = await fetch(`https://${host}${path}`, { headers })
    if (!res.ok) return `${file}: HTTP ${res.status} from R2`
    const buf = Buffer.from(await res.arrayBuffer())
    if (!valid(buf)) return `${file}: not a ${kind} file`
    got.push([file, buf])
  }
  // Written only once every file has arrived, so a partial set never ships
  mkdirSync(DIR, { recursive: true })
  for (const [file, buf] of got) writeFileSync(join(DIR, file), buf)
  return null
}

const WITH_FONT = `// Generated by scripts/fetch-fonts.mjs. Do not edit; not committed.
import localFont from "next/font/local"

export const fernAvailable = true
export const fern = localFont({
  src: [
${FILES.map((f) => `    { path: "../fonts-private/${f.file}", weight: "${f.weight}", style: "${f.style}" },`).join("\n")}
  ],
  display: "swap",
  variable: "--font-text",
  fallback: ["Charter", "Bitstream Charter", "Iowan Old Style", "Georgia", "serif"],
  adjustFontFallback: "Times New Roman",
})
`
const WITHOUT_FONT = `// Generated by scripts/fetch-fonts.mjs. Do not edit; not committed.
// Fern Text was not available for this build, so the body is set in Source Serif 4 (OFL;
// licence in public/fonts/SourceSerif4-OFL.txt). size-adjust 93% brings its x-height
// (0.475) to Fern's (0.443), so the type sizes in globals.css hold for both.
import localFont from "next/font/local"

export const fernAvailable = false
export const fern = localFont({
  src: [
    { path: "../public/fonts/Source Serif 4 Regular.woff2", weight: "400", style: "normal" },
    { path: "../public/fonts/Source Serif 4 Italic.woff2", weight: "400", style: "italic" },
    { path: "../public/fonts/Source Serif 4 Bold.woff2", weight: "700", style: "normal" },
    { path: "../public/fonts/Source Serif 4 Bold It.woff2", weight: "700", style: "italic" },
  ],
  display: "swap",
  variable: "--font-text",
  fallback: ["Charter", "Bitstream Charter", "Iowan Old Style", "Georgia", "serif"],
  adjustFontFallback: "Times New Roman",
  declarations: [{ prop: "size-adjust", value: "93%" }],
})
`

// The drop cap is an ornament: a build without it is complete, so it never fails one
const WITH_CAPS = `
export const dropcapAvailable = true
export const dropcap = localFont({
  src: "../fonts-private/${CAPS[0].file}",
  weight: "400",
  display: "block",
  variable: "--font-dropcap",
  preload: false,
  adjustFontFallback: false,
})
`
const WITHOUT_CAPS = `
export const dropcapAvailable = false
export const dropcap = { variable: "" }
`

async function fetched(files, valid, kind, name) {
  if (present(files)) {
    console.log(`fonts: ${name} already in fonts-private/`)
    return null
  }
  const why = await download(files, valid, kind).catch((e) => `download failed: ${e.message}`)
  if (!why) console.log(`fonts: ${name} fetched from R2`)
  return why
}

async function main() {
  loadEnvFile()
  const why = await fetched(FILES, isWoff2, "WOFF2", "Fern Text")
  const ok = !why && present(FILES)
  const whyCaps = await fetched(CAPS, isTtf, "TrueType", "Mediaeval Caps")
  const caps = !whyCaps && present(CAPS)
  if (!caps) console.warn(`fonts: building without Mediaeval Caps (${whyCaps ?? "file missing"}); posts open without a drop cap`)
  if (!ok) console.warn(`fonts: building without Fern Text (${why ?? "files missing"}); the body is set in Source Serif 4`)
  // Required on a production deploy: fail there rather than publish the fallback
  if (!ok && process.env.VERCEL_ENV === "production") {
    console.error("fonts: refusing to build production without Fern Text")
    process.exit(1)
  }
  const next = (ok ? WITH_FONT : WITHOUT_FONT) + (caps ? WITH_CAPS : WITHOUT_CAPS)
  if (!existsSync(OUT) || readFileSync(OUT, "utf8") !== next) writeFileSync(OUT, next)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
