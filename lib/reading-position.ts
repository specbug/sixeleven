"use client"

import { useEffect, useState } from "react"

// Where the reader is in a post, for the two instruments that show it: the Rule in the left
// margin (from 1280px) and the running head (below). Only the one on screen tracks, and
// the page is measured when its layout changes, never while it scrolls: a scroll frame is
// arithmetic on window.scrollY and one state update.

export type Reading = {
  progress: number // 0–1 through the post's body
  current: number // index of the section being read, -1 before the first
  scrolled: boolean // the page has left its top
  pastTitle: boolean // the body has reached the top of the screen
  marks: number[] // where each section starts, 0–1
}

const START: Reading = { progress: 0, current: -1, scrolled: false, pastTitle: false, marks: [] }
const clamp = (v: number) => Math.min(1, Math.max(0, v))

// `ids`: the sections' heading ids. `media`: the widths at which the caller is on screen.
export function useReading(ids: string[], media: string): Reading {
  const [reading, setReading] = useState(START)
  const key = ids.join("\n")

  useEffect(() => {
    const sectionIds = key ? key.split("\n") : []
    const query = window.matchMedia(media)
    let stop = () => {}

    const start = () => {
      const content = document.querySelector<HTMLElement>("[data-post-body]")
      if (!content) return
      let frame = 0
      // Page geometry, in document coordinates
      let top = 0
      let span = 1
      let maxScroll = 1
      let tops: number[] = []
      let marks: number[] = []

      const update = () => {
        frame = 0
        const scrollY = window.scrollY
        // The reading line starts a third of the way down the viewport and slides to its
        // bottom as the page scrolls to its end, so the last lines of a post, which can never
        // scroll up to the one-third mark, still count as read: progress reaches 1 at the end
        const through = Math.min(1, scrollY / maxScroll)
        const line = window.innerHeight * (0.33 + 0.67 * through)
        const progress = clamp((line - (top - scrollY)) / span)
        let current = -1 // none until the first heading crosses the reading line
        tops.forEach((t, i) => {
          if (t - scrollY <= line) current = i
        })
        const scrolled = scrollY > 8
        const pastTitle = top - scrollY < 64
        setReading((was) =>
          was.progress === progress && was.current === current && was.scrolled === scrolled && was.pastTitle === pastTitle && was.marks === marks
            ? was
            : { progress, current, scrolled, pastTitle, marks },
        )
      }

      const measure = () => {
        const box = content.getBoundingClientRect()
        top = box.top + window.scrollY
        span = Math.max(1, box.height)
        maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
        const found = sectionIds.map((id) => document.getElementById(id))
        tops = found.map((el) => (el ? el.getBoundingClientRect().top + window.scrollY : Infinity))
        const next = tops.map((t) => (t === Infinity ? 0 : clamp((t - top) / span)))
        if (next.length !== marks.length || next.some((m, i) => m !== marks[i])) marks = next
        update()
      }

      const onScroll = () => {
        if (!frame) frame = requestAnimationFrame(update)
      }

      measure()
      document.fonts?.ready.then(measure)
      // The body grows as figures load; the page above it can change too (the Contents toggle)
      const ro = new ResizeObserver(measure)
      ro.observe(content)
      ro.observe(document.body)
      window.addEventListener("scroll", onScroll, { passive: true })
      window.addEventListener("resize", measure)
      stop = () => {
        ro.disconnect()
        window.removeEventListener("scroll", onScroll)
        window.removeEventListener("resize", measure)
        if (frame) cancelAnimationFrame(frame)
        stop = () => {}
      }
    }

    const sync = () => {
      stop()
      if (query.matches) start()
    }
    sync()
    query.addEventListener("change", sync)
    return () => {
      query.removeEventListener("change", sync)
      stop()
    }
  }, [key, media])

  return reading
}
