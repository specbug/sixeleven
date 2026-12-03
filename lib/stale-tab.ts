// A tab left open across a deploy still runs the old site, whose script files the new
// deploy has replaced. The first click that needs one of them fails, and without help the
// reader sees nothing happen, or an error page. Recovery is a normal page load of where
// they were going, which fetches the new site.

const KEY = "sixeleven:stale-recovery"
const RECENT_CLICK = 10_000
const ONCE_EVERY = 30_000

let clicked: { href: string; at: number } | null = null

// Called on every click on a link within the site
export function noteClick(href: string) {
  clicked = { href, at: Date.now() }
}

export const recentClick = () => (clicked && Date.now() - clicked.at < RECENT_CLICK ? clicked.href : null)

export function isChunkFailure(error: unknown) {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? "")
  return /ChunkLoadError|Loading (CSS )?chunk [\w-]+ failed|dynamically imported module/i.test(text)
}

// Loads the page the reader was heading for (or the one they are on) from the server.
// At most once in 30 seconds, so a page that is really broken does not reload in a loop.
// Returns whether a load was started.
export function recover(): boolean {
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY) || 0) < ONCE_EVERY) return false
    sessionStorage.setItem(KEY, String(Date.now()))
  } catch {
    return false // no way to remember the attempt, so no way to rule out a loop
  }
  const to = recentClick()
  if (to && to !== window.location.href) window.location.assign(to)
  else window.location.reload()
  return true
}
