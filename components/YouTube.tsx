"use client"

import { useEffect, useRef, useState } from "react"
import { preconnect } from "react-dom"

// A YouTube video that costs nothing until it is played: the video's own still and a play
// button, in the same 16:9 box the player takes. The player (over a megabyte of script,
// and YouTube's cookies) loads when the reader presses play.
export default function YouTube({ id, title }: { id: string; title: string }) {
  const [playing, setPlaying] = useState(false)
  // The largest still first; not every video has one
  const [still, setStill] = useState<"maxresdefault" | "sddefault">("maxresdefault")
  const [shown, setShown] = useState(false)
  const img = useRef<HTMLImageElement>(null)

  // YouTube answers a missing still with a 120px grey stand-in, not an error
  const check = () => {
    const el = img.current
    if (!el?.complete || el.naturalWidth === 0) return
    if (el.naturalWidth <= 120 && still === "maxresdefault") setStill("sddefault")
    else setShown(true)
  }
  // The still may have loaded before this ran
  useEffect(check)

  if (playing) {
    return (
      <iframe
        src={`https://www.youtube.com/embed/${id}?autoplay=1`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="block w-full aspect-video"
      ></iframe>
    )
  }

  const warm = () => {
    preconnect("https://www.youtube.com")
    preconnect("https://i.ytimg.com")
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      onPointerEnter={warm}
      onFocus={warm}
      aria-label={`Play video: ${title}`}
      className="yt-facade group relative block w-full aspect-video overflow-hidden bg-[var(--grid)] cursor-pointer"
    >
      <img
        ref={img}
        src={`https://i.ytimg.com/vi/${id}/${still}.jpg`}
        alt=""
        loading="lazy"
        decoding="async"
        onLoad={check}
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${shown ? "opacity-100" : "opacity-0"}`}
      />
      {/* A primary button: solid ink, the mark in the paper's colour; the hairline keeps it legible on a dark still */}
      <span className="absolute inset-0 m-auto flex h-12 w-16 items-center justify-center border border-[var(--ground)] bg-[var(--ink)] text-[var(--ground)]">
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M7 4.5v11l9-5.5z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      </span>
    </button>
  )
}
