"use client"

import { useEffect } from "react"
import { isChunkFailure, noteClick, recentClick, recover } from "@/lib/stale-tab"

// Watches for the failures a stale tab produces (see lib/stale-tab.ts) and recovers from
// them before the reader notices: a script of the old site that no longer exists, right
// after a click, becomes a normal page load of the link they clicked.
export default function StaleTabGuard() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null
      if (link && link.origin === window.location.origin && !link.target && !link.hasAttribute("download")) noteClick(link.href)
    }
    const onError = (event: Event) => {
      const el = event.target
      // A script or stylesheet of the site failed to load. Only a click makes that the
      // reader's problem: a failed prefetch is retried when it is needed.
      const ours =
        (el instanceof HTMLScriptElement && el.src.includes("/_next/static/")) ||
        (el instanceof HTMLLinkElement && el.rel === "stylesheet" && el.href.includes("/_next/static/"))
      if (ours) {
        if (recentClick()) recover()
      } else if (event instanceof ErrorEvent && isChunkFailure(event.error ?? event.message)) recover()
    }
    const onRejection = (event: PromiseRejectionEvent) => {
      if (isChunkFailure(event.reason)) recover()
    }
    document.addEventListener("click", onClick, true)
    window.addEventListener("error", onError, true)
    window.addEventListener("unhandledrejection", onRejection)
    return () => {
      document.removeEventListener("click", onClick, true)
      window.removeEventListener("error", onError, true)
      window.removeEventListener("unhandledrejection", onRejection)
    }
  }, [])
  return null
}
