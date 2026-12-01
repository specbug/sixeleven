// The drop cap a post opens on: Mediaeval Caps, Dieter Steffmann's Lombardic initials.
// The font is free to use but not to republish, so, like Fern, its file is fetched at
// build time and is not in this repository (scripts/fetch-fonts.mjs).

export const DROPCAP_FACE = "Mediaeval Caps"
export const DROPCAP_URL = "https://www.1001fonts.com/mediaeval-caps-font.html"

// Advance width of each capital, in ems of the font: the key laid over the cap (see
// .dropcap-key in globals.css) takes its width from this. Only these letters get a cap.
export const DROPCAP_ADVANCE: Record<string, number> = {
  A: 0.863, B: 0.82, C: 0.799, D: 0.856, E: 0.824, F: 0.848, G: 0.808, H: 0.848, I: 0.658,
  J: 0.865, K: 0.827, L: 0.851, M: 0.933, N: 0.828, O: 0.8, P: 0.776, Q: 0.806, R: 0.926,
  S: 0.788, T: 0.856, U: 0.873, V: 0.773, W: 1.01, X: 0.889, Y: 0.848, Z: 0.851,
}
