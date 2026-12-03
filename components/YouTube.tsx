"use client"

import { useState } from "react"
import { preconnect } from "react-dom"
import type { Still } from "@/lib/youtube"

// A YouTube video that costs nothing until it is played: the video's own still and a play
// button, in the same 16:9 box the player takes. The player (over a megabyte of script,
// and YouTube's cookies) loads when the reader presses play. `still` is chosen at build
// time (lib/youtube.ts).
export default function YouTube({ id, title, still = "sddefault" }: { id: string; title: string; still?: Still }) {
  const [playing, setPlaying] = useState(false)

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

  const warm = () => preconnect("https://www.youtube.com")

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      onPointerEnter={warm}
      onFocus={warm}
      aria-label={`Play video: ${title}`}
      className="yt-facade group relative block w-full aspect-video overflow-hidden bg-[var(--grid)] cursor-pointer"
    >
      {/* The standard still is 4:3 with bars above and below; cover crops them away */}
      <img
        src={`https://i.ytimg.com/vi/${id}/${still}.jpg`}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover"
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
