import type { CSSProperties } from "react"
import { tokenize, type Token } from "@/lib/highlight"

interface CodeBlockProps {
  code: string
  language: string
  showLineNumbers?: boolean
}

// Syntax tinted from the site's pigments, darkened and quietened so code reads as
// coloured ink beside the brighter link signal: keywords ultramarine, strings violet,
// numbers and constants a deep rose, tags and properties cinnabar. Comments and punctuation
// recede in the lighter inks; names stay ink.
const PLAIN: CSSProperties = { color: "var(--ink)", backgroundColor: "var(--sheet)" }
const STYLES: Array<{ types: string[]; style: CSSProperties }> = [
  { types: ["comment", "prolog", "doctype", "cdata"], style: { color: "var(--ink-3)", fontStyle: "italic" } },
  { types: ["punctuation", "operator"], style: { color: "var(--ink-3)" } },
  { types: ["keyword", "atrule", "selector", "important", "builtin"], style: { color: "var(--code-keyword)" } },
  { types: ["string", "char", "attr-value", "regex", "inserted", "url"], style: { color: "var(--code-string)" } },
  { types: ["number", "boolean", "constant", "symbol", "variable"], style: { color: "var(--code-number)" } },
  { types: ["function", "class-name"], style: { color: "var(--ink)" } },
  { types: ["tag", "property", "attr-name", "deleted", "namespace"], style: { color: "var(--code-tag)" } },
]
const BY_TYPE: Record<string, CSSProperties> = {}
for (const { types, style } of STYLES) for (const type of types) BY_TYPE[type] = { ...BY_TYPE[type], ...style }
BY_TYPE.plain = { color: PLAIN.color }

// A token takes the styles of every Prism type it sits in, the innermost last
function styleFor({ types, empty }: Token): CSSProperties | undefined {
  if (types.length === 1 && types[0] === "plain") return empty ? { display: "inline-block" } : undefined
  if (types.length === 1 && empty) return BY_TYPE[types[0]]
  return Object.assign(empty ? { display: "inline-block" } : {}, ...types.map((type) => BY_TYPE[type]))
}

// Rendered when the site is built (see lib/highlight.ts): the page carries finished,
// coloured markup and no highlighter.
export function CodeBlock({ code, language, showLineNumbers = true }: CodeBlockProps) {
  const lang = language.toLowerCase()
  const lines = tokenize(code, lang)
  // A lone "1" carries no information - number only multi-line blocks
  const numbered = showLineNumbers && lines.length > 1

  // JetBrains Mono ligatures on (see code, pre in globals.css): each keeps its cells
  return (
    <div className="my-8">
      <pre
        className={`prism-code language-${lang} -mx-4 md:mx-0 px-4 md:px-6 py-5 border-y md:border border-[var(--rule)] overflow-auto text-[0.8125rem] md:text-[0.875rem] leading-[1.7]`}
        style={PLAIN}
      >
        {lines.map((line, i) => (
          <div key={i} style={BY_TYPE.plain} className="table-row">
            {numbered && (
              <span className="table-cell text-right pr-5 select-none font-flex text-[0.75rem] [font-variant-numeric:tabular-nums] text-[var(--ink-3)]">
                {i + 1}
              </span>
            )}
            <span className="table-cell">
              {line.map((token, key) => (
                <span key={key} className={["token", ...token.types].join(" ")} style={styleFor(token)}>
                  {token.content}
                </span>
              ))}
            </span>
          </div>
        ))}
      </pre>
    </div>
  )
}
