"use client"

import { useEffect } from "react"

// Puts each sidenote's first baseline on the baseline of the line that cites it. Both
// baselines come from zero-size inline-blocks, whose bottom edge is the baseline of their
// line: one just before the citing numeral, one at the start of the note. A note that
// would overlap the note or caption above it moves down just far enough to clear it.
function alignMarginNotes() {
  document.querySelectorAll<HTMLElement>("[data-note]").forEach((note) => {
    const anchor = document.querySelector<HTMLElement>(`[data-note-anchor="${note.dataset.note}"]`)
    const own = note.querySelector<HTMLElement>("[data-note-baseline]")
    const parent = note.offsetParent as HTMLElement | null
    if (!anchor || !own || !parent || note.offsetWidth === 0) return
    note.style.top = "0px"
    const parentTop = parent.getBoundingClientRect().top
    const noteBox = note.getBoundingClientRect()
    let top = anchor.getBoundingClientRect().bottom - parentTop - (own.getBoundingClientRect().bottom - noteBox.top)
    // The lowest margin item before this one (in reading order) that starts at or above it
    // and reaches into it. "At" matters: two notes cited on the same line start level.
    let floor = -Infinity
    document.querySelectorAll<HTMLElement>("[data-note], [data-margin]").forEach((other) => {
      if (other === note || other.offsetWidth === 0) return
      if (!(other.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING)) return
      const r = other.getBoundingClientRect()
      if (Math.abs(r.left - noteBox.left) < 4 && r.top <= parentTop + top) floor = Math.max(floor, r.bottom)
    })
    if (floor + 8 > parentTop + top) top = floor + 8 - parentTop
    note.style.top = `${top}px`
  })
}

// The only part of a document's body that runs in the browser: the body itself is
// rendered when the site is built (see enhanced-markdown.tsx). Mounted only where a
// document has sidenotes.
export default function MarginNotes() {
  useEffect(() => {
    alignMarginNotes()
    document.fonts?.ready.then(alignMarginNotes)
    window.addEventListener("resize", alignMarginNotes)
    // Images change line positions as they load
    const ro = new ResizeObserver(() => alignMarginNotes())
    ro.observe(document.body)
    return () => {
      window.removeEventListener("resize", alignMarginNotes)
      ro.disconnect()
    }
  }, [])
  return null
}
