import katex from "katex"

// Maths, rendered when the site is built: KaTeX turns each expression into MathML, and the
// browser lays it out with an OpenType maths font (TeX Gyre Pagella Math, see .katex in
// globals.css), which carries its own spacing, stretchy delimiters and italic correction.
// No KaTeX reaches the reader: the page arrives with its maths already in it.

// Chrome honours mathvariant="normal" only, so bold, italic and double-struck runs are
// rewritten as Unicode mathematical alphanumerics (𝐟, 𝟏𝟎, ℝ), which every browser draws.
// Each entry: [A, a, 0] code points, with the letters Unicode places elsewhere.
const ALPHABETS: Record<string, { base: [number, number, number | null]; holes?: Record<string, number> }> = {
  bold: { base: [0x1d400, 0x1d41a, 0x1d7ce] },
  italic: { base: [0x1d434, 0x1d44e, null], holes: { h: 0x210e } },
  "bold-italic": { base: [0x1d468, 0x1d482, 0x1d7ce] },
  "double-struck": {
    base: [0x1d538, 0x1d552, 0x1d7d8],
    holes: { C: 0x2102, H: 0x210d, N: 0x2115, P: 0x2119, Q: 0x211a, R: 0x211d, Z: 0x2124 },
  },
}

function toAlphabet(variant: string, text: string) {
  const { base, holes } = ALPHABETS[variant]
  // Leave HTML entities (&nbsp;, &amp;) intact
  return text
    .split(/(&[#\w]+;)/)
    .map((part) =>
      part.startsWith("&")
        ? part
        : Array.from(part, (ch) => {
            if (holes?.[ch]) return String.fromCodePoint(holes[ch])
            if (ch >= "A" && ch <= "Z") return String.fromCodePoint(base[0] + ch.charCodeAt(0) - 65)
            if (ch >= "a" && ch <= "z") return String.fromCodePoint(base[1] + ch.charCodeAt(0) - 97)
            if (ch >= "0" && ch <= "9" && base[2] !== null) return String.fromCodePoint(base[2] + ch.charCodeAt(0) - 48)
            return ch
          }).join(""),
    )
    .join("")
}

const VARIANT_RUN = /<(mi|mn|mtext)([^>]*?)\smathvariant="(bold|italic|bold-italic|double-struck)"([^>]*)>([^<]*)<\/\1>/g

// KaTeX's MathML is plain, well-formed markup (elements, double-quoted attributes, text),
// so a small reader is enough to walk it without a DOM.
type El = { tag: string; attrs: string; children: Array<El | string> }
const TOKEN = /<\/([\w:-]+)\s*>|<([\w:-]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>|[^<]+/g

function parse(markup: string): El {
  const root: El = { tag: "", attrs: "", children: [] }
  const stack = [root]
  for (const m of markup.matchAll(TOKEN)) {
    const top = stack[stack.length - 1]
    if (m[1]) stack.pop()
    else if (m[2]) {
      const el: El = { tag: m[2], attrs: m[3] ?? "", children: [] }
      top.children.push(el)
      if (!m[4]) stack.push(el)
    } else top.children.push(m[0])
  }
  return root
}

const serialize = (node: El | string): string =>
  typeof node === "string"
    ? node
    : node.tag === ""
      ? node.children.map(serialize).join("")
      : `<${node.tag}${node.attrs}>${node.children.map(serialize).join("")}</${node.tag}>`

const attr = (el: El, name: string) => el.attrs.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]

function addStyle(el: El, css: string) {
  const had = attr(el, "style")
  el.attrs = had !== undefined ? el.attrs.replace(/\sstyle="[^"]*"/, ` style="${had.replace(/;?\s*$/, ";")} ${css}"`) : `${el.attrs} style="${css}"`
}

// Chrome ignores an <mtable>'s columnalign, columnspacing and rowspacing, so `aligned`
// and `align*` lose their alignment on the = sign. Copy each column's alignment and the
// table's spacing onto its cells, where Chrome does respect them. Columns past the last
// listed value take the last one, as MathML specifies.
function alignTables(node: El | string) {
  if (typeof node === "string") return
  if (node.tag === "mtable") {
    const aligns = (attr(node, "columnalign") || "").split(/\s+/).filter(Boolean)
    const colGap = attr(node, "columnspacing")
    const rowGap = attr(node, "rowspacing")
    for (const row of node.children) {
      if (typeof row === "string") continue
      row.children
        .filter((c): c is El => typeof c !== "string")
        .forEach((cell, i) => {
          const css: string[] = []
          if (aligns.length) css.push(`text-align: ${aligns[Math.min(i, aligns.length - 1)]};`)
          if (colGap && i > 0) css.push(`padding-inline-start: ${colGap};`)
          if (rowGap) css.push(`padding-block: calc(${rowGap} / 2);`)
          if (css.length) addStyle(cell, css.join(" "))
        })
    }
  }
  node.children.forEach(alignTables)
}

const cache = new Map<string, string>()

// One expression as MathML markup, ready to place in the page
export function renderMath(tex: string, displayMode: boolean): string {
  const key = `${displayMode ? "D" : "I"}${tex}`
  const hit = cache.get(key)
  if (hit !== undefined) return hit
  const markup = katex
    .renderToString(tex, { displayMode, output: "mathml", throwOnError: false, errorColor: "var(--cinnabar)", strict: "ignore" })
    .replace(VARIANT_RUN, (_m, tag, before, variant, after, text) => {
      // An <mi> keeps mathvariant="normal" so a single letter isn't italicised again
      const keep = tag === "mi" ? ' mathvariant="normal"' : ""
      return `<${tag}${before}${keep}${after}>${toAlphabet(variant, text)}</${tag}>`
    })
  const tree = parse(markup)
  alignTables(tree)
  const out = serialize(tree)
  cache.set(key, out)
  return out
}
