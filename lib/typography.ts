// Real characters at render time; the authored text is left as written.
import { DROPCAP_ADVANCE, DROPCAP_FACE, DROPCAP_URL } from "./dropcap"

// Straight quotes to curly ones. `before` is the character preceding the string, so a
// quote at the start of a text node opens or closes according to what came before it.
export function smartQuotes(text: string, before = " "): string {
  let out = ""
  let prev = before
  for (const ch of text) {
    if (ch === "'") {
      out += /[\s([{“‘—–-]/.test(prev) || prev === "" ? "‘" : "’"
    } else if (ch === '"') {
      out += /[\s([{‘—–-]/.test(prev) || prev === "" ? "“" : "”"
    } else {
      out += ch
    }
    prev = ch
  }
  return out
}

// A remark plugin applying smartQuotes to prose text: never inside code, and never inside
// inline `$…$` math, where an apostrophe is a prime.
export function remarkSmartQuotes() {
  return (tree: any) => {
    let prev = " "
    const walk = (node: any) => {
      if (node.type === "code" || node.type === "inlineCode" || node.type === "html") {
        prev = "x"
        return
      }
      if (node.type === "text" && typeof node.value === "string") {
        const parts = node.value.split("$")
        node.value = parts
          .map((part: string, i: number) => {
            if (i % 2 === 1) return part // inside $…$
            const done = smartQuotes(part, prev)
            if (part) prev = part[part.length - 1]
            return done
          })
          .join("$")
        return
      }
      node.children?.forEach(walk)
    }
    walk(tree)
  }
}

// "Oct 2026"
export const monthYear = (date: string) =>
  new Date(date).toLocaleDateString("en-US", { month: "short", year: "numeric" })

// "October 18, 2026"
export const fullDate = (date: string) =>
  new Date(date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })

// Marks the paragraph a post opens on, so it can start with a line of small capitals: the
// first top-level paragraph of real prose (120 characters or more, so a one-line pointer
// such as "Preprint: doi…" is passed over). When it begins with a capital A to Z it also
// takes a drop cap: the text is left whole (the cap is its ::first-letter), and a key is
// laid over the cap that names the letter and the typeface, since a Lombardic C or M is
// not everyone's C or M.
export function rehypeOpening() {
  const text = (node: any): string => (node.type === "text" ? node.value : (node.children ?? []).map(text).join(""))
  return (tree: any) => {
    const first = (tree.children ?? []).find((n: any) => n.type === "element" && n.tagName === "p" && text(n).trim().length >= 120)
    if (!first) return
    first.properties = { ...first.properties, "data-opening": "" }
    const letter = text(first).trim()[0]
    const advance = DROPCAP_ADVANCE[letter]
    if (!advance) return
    first.properties["data-dropcap"] = letter
    first.properties.style = `--dc-w:${advance}`
    first.children.push({
      type: "element",
      tagName: "a",
      properties: {
        href: DROPCAP_URL,
        className: ["dropcap-key"],
        "data-dropcap-key": "",
        "data-tip": `${letter} · ${DROPCAP_FACE}`,
        "aria-label": `Drop cap: the letter ${letter}, set in ${DROPCAP_FACE}`,
      },
      children: [],
    })
  }
}
