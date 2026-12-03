// Which still to show for a YouTube video before it is played. Not every video has the
// large one (1280px), and asking for a missing one from the reader's browser logs a 404,
// so the question is settled once, when the site is built. If YouTube cannot be reached
// then, the standard still (640px, which every video has) is used.

export type Still = "maxresdefault" | "sddefault"

const known = new Map<string, Promise<Still>>()

export function youtubeStill(id: string): Promise<Still> {
  let still = known.get(id)
  if (!still) {
    still = fetch(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, { method: "HEAD", signal: AbortSignal.timeout(4000) })
      .then((res): Still => (res.ok ? "maxresdefault" : "sddefault"))
      .catch((): Still => "sddefault")
    known.set(id, still)
  }
  return still
}
