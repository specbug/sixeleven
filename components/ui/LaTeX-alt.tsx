import { renderMath } from "@/lib/math"

// Maths arrives in the page as finished MathML (see lib/math.ts): nothing to load or run
// in the browser, and nothing that fills in after the text.

export function BlockMath({ children }: { children: string }) {
  return <div className="math-block" dangerouslySetInnerHTML={{ __html: renderMath(children, true) }} />
}

export function InlineMath({ children }: { children: string }) {
  return <span dangerouslySetInnerHTML={{ __html: renderMath(children, false) }} />
}
