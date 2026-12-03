"use client"

import { useEffect, useState } from "react"
import { isChunkFailure, recover } from "@/lib/stale-tab"

// What a page shows when it fails to render in the browser. The usual cause is a tab left
// open across a deploy (see lib/stale-tab.ts): that is recovered by loading the page afresh,
// and nothing is shown. Anything else gets a plain line and a way to try again.
export default function PageError({ error, reset }: { error: Error; reset: () => void }) {
  const [recovering, setRecovering] = useState(true)

  useEffect(() => {
    setRecovering(isChunkFailure(error) && recover())
  }, [error])

  if (recovering) return null

  return (
    <div>
      <h1 className="title text-[2.5rem] md:text-[3.25rem] mb-6">Couldn’t load page.</h1>
      <p>
        <button type="button" onClick={reset} className="font-flex text-[0.875rem] px-4 py-2 bg-[var(--ink)] text-[var(--ground)]">
          Retry
        </button>
      </p>
    </div>
  )
}
