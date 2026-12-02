"use client"

// "Try to fake the dip": the planet's fitted transit against the best eclipse of the faint
// neighbour by a companion of the reader's chosen size, over the four TESS transits.
// For each size the binary's chord, speed and share of the light (up to 0.4%, the paper's
// bound) were fitted to the 36 fifteen-minute averages in advance, so the curve shown is the
// best fake that size allows. The planet's curve is the paper's fit. Data and fits:
// content/data/tic402710280-binary.json.
import { useEffect, useRef, useState } from "react"
import data from "@/content/data/tic402710280-binary.json"

const T = data.tMax
const N = data.planet.curve.length
const U1 = 0.39
const U2 = 0.21
const START = data.fits.findIndex((f) => f.k === 1)

const at = (arr: number[], t: number) => {
  const i = ((t + T) / (2 * T)) * (N - 1)
  const j = Math.max(0, Math.min(N - 2, Math.floor(i)))
  const f = i - j
  return arr[j] * (1 - f) + arr[j + 1] * f
}
const signed = (x: number, d = 0) => (x < 0 ? "−" : x > 0 ? "+" : "") + Math.abs(x).toFixed(d)
const ppm = (x: number) => (x < 0 ? "−" : "") + Math.round(Math.abs(x))

export default function FakeBinary() {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [fi, setFi] = useState(START)
  const [t, setT] = useState(-1.5)
  const [tick, setTick] = useState(0) // redraws on resize and theme change
  const dragging = useRef(false)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setTick((n) => n + 1))
    ro.observe(el)
    const mo = new MutationObserver(() => setTick((n) => n + 1))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    document.fonts?.ready.then(() => setTick((n) => n + 1))
    return () => {
      ro.disconnect()
      mo.disconnect()
    }
  }, [])

  useEffect(() => {
    const el = box.current
    const cv = canvas.current
    if (!el || !cv) return
    const W = el.clientWidth
    if (!W) return
    const narrow = W < 470
    const sceneH = narrow ? 130 : 142
    const gap = 30
    const ph = narrow ? 200 : 220
    const H = sceneH + gap + ph
    const dpr = window.devicePixelRatio || 1
    cv.width = Math.round(W * dpr)
    cv.height = Math.round(H * dpr)
    cv.style.height = `${H}px`
    const c = cv.getContext("2d")
    if (!c) return
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, W, H)

    const css = getComputedStyle(el)
    const v = (n: string) => css.getPropertyValue(n).trim()
    const ink = v("--ink"), ink2 = v("--ink-2"), ink3 = v("--ink-3"), sheet = v("--sheet")
    const planetCol = v("--viridian"), fakeCol = v("--cinnabar"), here = v("--ultramarine")
    const font = v("--font-flex") || "sans-serif"
    const fit = data.fits[fi]
    const pl = at(data.planet.curve, t)

    // The two systems: the star and its planet; the neighbour and the companion. Each frame is
    // 8.9 stellar radii wide, so no body reaches its edge. Stars carry the paper's limb darkening.
    const sw = Math.min(W / 2 - 8, 280)
    const R = Math.min(narrow ? 20 : 24, sw / 8.9, (sceneH - 48) / 3.25)
    const cy = 6 + R
    const star = (cx: number, faint = false) => {
      c.globalAlpha = faint ? 0.42 : 1
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, R)
      const sc = v("--star-c"), se = v("--star-e")
      for (let i = 0; i <= 20; i++) {
        const r = i / 20, mu = Math.sqrt(Math.max(0, 1 - r * r)), m = 1 - mu, I = 1 - U1 * m - U2 * m * m
        g.addColorStop(r, `color-mix(in oklab, ${sc} ${(((I - 0.4) / 0.6) * 100).toFixed(1)}%, ${se})`)
      }
      c.beginPath()
      c.arc(cx, cy, R, 0, 2 * Math.PI)
      c.fillStyle = g
      c.fill()
      c.globalAlpha = 1
    }
    // Under each system its name, and what it covers: the planet a share of the bright star's
    // light; the companion a share of the faint neighbour's, which is itself 0.4% of the light
    const key = (cx: number, name: string, col: string, dash: boolean, note: string) => {
      c.font = `420 12px ${font}`
      const tw = c.measureText(name).width, kx = cx - (tw + 18) / 2, ky = sceneH - 22
      c.strokeStyle = col
      c.lineWidth = 1.75
      c.lineCap = "round"
      c.setLineDash(dash ? [4, 3] : [])
      c.beginPath()
      c.moveTo(kx, ky - 4)
      c.lineTo(kx + 12, ky - 4)
      c.stroke()
      c.setLineDash([])
      c.fillStyle = ink2
      c.textAlign = "left"
      c.textBaseline = "alphabetic"
      c.fillText(name, kx + 18, ky)
      c.font = `400 ${narrow ? 10.5 : 11}px ${font}`
      c.fillStyle = ink3
      c.textAlign = "center"
      c.fillText(note, cx, sceneH - 4)
    }
    const left = W / 4, right = (3 * W) / 4
    star(left)
    c.beginPath()
    c.arc(left + data.planet.v * t * R, cy + data.planet.b * R, Math.max(data.planet.k * R, 1.6), 0, 2 * Math.PI)
    c.fillStyle = ink
    c.fill()
    key(left, "planet", planetCol, false, `covers ${(-Math.min(...data.planet.curve) / 1e4).toFixed(2)}% of the light`)
    star(right, true)
    c.beginPath()
    c.arc(right + fit.v * t * R, cy + fit.b * R, fit.k * R, 0, 2 * Math.PI)
    c.fillStyle = `color-mix(in oklab, ${fakeCol} 26%, transparent)`
    c.fill()
    c.lineWidth = 1.25
    c.strokeStyle = fakeCol
    c.setLineDash([4, 3])
    c.stroke()
    c.setLineDash([])
    key(right, "binary", fakeCol, true, `covers ${Math.round(fit.covered * 100)}% of ${(fit.share * 100).toFixed(1)}% of the light`)

    // The plot
    const L = narrow ? 46 : 48, R0 = W - 6, top = sceneH + gap + 4, base = H - 24
    const X = (h: number) => L + ((h + T) / (2 * T)) * (R0 - L)
    const Y = (p: number) => top + ((600 - p) / 3200) * (base - top)
    c.lineWidth = 1
    c.font = `400 10.5px ${font}`
    for (const p of [0, -1000, -2000]) {
      const y = Math.round(Y(p)) + 0.5
      c.strokeStyle = v(p === 0 ? "--rule" : "--grid")
      c.beginPath()
      c.moveTo(L, y)
      c.lineTo(R0, y)
      c.stroke()
      c.strokeStyle = ink
      c.beginPath()
      c.moveTo(L - 4, y)
      c.lineTo(L, y)
      c.stroke()
      c.fillStyle = ink2
      c.textAlign = "right"
      c.fillText(p === 0 ? "0" : ppm(p), L - 9, y + 3.8)
    }
    c.strokeStyle = ink
    c.beginPath()
    c.moveTo(L - 0.5, top - 4)
    c.lineTo(L - 0.5, base + 0.5)
    c.lineTo(R0, base + 0.5)
    c.stroke()
    for (let h = -4; h <= 4; h++) {
      const x = Math.round(X(h)) + 0.5, major = h % 2 === 0
      c.beginPath()
      c.moveTo(x, base + 0.5)
      c.lineTo(x, base + (major ? 5.5 : 3))
      c.stroke()
      if (major) {
        c.fillStyle = ink2
        c.textAlign = "center"
        c.fillText(h === 0 ? "0" : `${signed(h)} h`, x, base + 17)
      }
    }
    c.font = `400 11px ${font}`
    c.fillStyle = ink2
    c.textAlign = "left"
    c.fillText("brightness, ppm", L, top - 12)
    c.textAlign = "right"
    c.fillText(`χ²   planet ${data.chiPlanet.toFixed(0)}   binary ${fit.chi.toFixed(0)}`, R0, top - 12)

    c.save()
    c.beginPath()
    c.rect(L, top - 4, R0 - L, base - top + 4)
    c.clip()
    const x = Math.round(X(t)) + 0.5
    c.strokeStyle = here
    c.globalAlpha = 0.55
    c.beginPath()
    c.moveTo(x, top - 4)
    c.lineTo(x, base)
    c.stroke()
    c.globalAlpha = 1
    c.fillStyle = ink2
    for (const [bt, bf] of data.bins) {
      c.beginPath()
      c.arc(X(bt), Y(bf), 2.1, 0, 2 * Math.PI)
      c.fill()
    }
    const line = (arr: number[], col: string, dash: boolean) => {
      c.strokeStyle = col
      c.lineWidth = 1.75
      c.lineJoin = "round"
      c.lineCap = "round"
      c.setLineDash(dash ? [5, 4] : [])
      c.beginPath()
      arr.forEach((p, i) => {
        const xx = X(-T + (i * 2 * T) / (N - 1)), yy = Y(p)
        if (i) c.lineTo(xx, yy)
        else c.moveTo(xx, yy)
      })
      c.stroke()
      c.setLineDash([])
    }
    line(fit.curve, fakeCol, true)
    line(data.planet.curve, planetCol, false)
    for (const [p, col] of [[at(fit.curve, t), fakeCol], [pl, planetCol]] as const) {
      c.beginPath()
      c.arc(x, Y(p), 5, 0, 2 * Math.PI)
      c.fillStyle = sheet
      c.fill()
      c.beginPath()
      c.arc(x, Y(p), 3.1, 0, 2 * Math.PI)
      c.fillStyle = col
      c.fill()
    }
    c.restore()
  }, [fi, t, tick])

  const timeFrom = (e: React.PointerEvent) => {
    const el = box.current
    if (!el) return
    const r = el.getBoundingClientRect(), W = r.width, L = W < 470 ? 46 : 48
    setT(Math.max(-T, Math.min(T, ((e.clientX - r.left - L) / (W - 6 - L)) * 2 * T - T)))
  }
  const fit = data.fits[fi]

  return (
    <span className="fake-binary block font-flex">
      <span className="flex items-center gap-3 text-[0.75rem] text-[var(--ink-2)] mb-3">
        <label htmlFor="companion-size">Companion size</label>
        <input
          id="companion-size"
          type="range"
          min={0}
          max={data.fits.length - 1}
          step={1}
          value={fi}
          onChange={(e) => setFi(Number(e.target.value))}
          aria-valuetext={`${fit.k.toFixed(2)} times the eclipsed star`}
        />
        <output htmlFor="companion-size" className="text-[var(--ink)] [font-feature-settings:'tnum'_1] min-w-[4.5em]">
          {fit.k.toFixed(2)} ×
        </output>
      </span>
      <span
        ref={box}
        className="fake-binary-plot block"
        tabIndex={0}
        role="slider"
        aria-label="Time from mid-transit"
        aria-valuemin={-T}
        aria-valuemax={T}
        aria-valuenow={Number(t.toFixed(1))}
        aria-valuetext={`${signed(t, 1)} hours from mid-transit`}
        onPointerDown={(e) => {
          dragging.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          timeFrom(e)
        }}
        onPointerMove={(e) => {
          if (dragging.current || e.pointerType === "mouse") timeFrom(e)
        }}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 1 : 0.1
          if (e.key === "ArrowRight") setT((x) => Math.min(T, x + step))
          else if (e.key === "ArrowLeft") setT((x) => Math.max(-T, x - step))
          else return
          e.preventDefault()
        }}
      >
        <canvas
          ref={canvas}
          className="block w-full"
          role="img"
          aria-label={`The planet's transit (chi-squared ${data.chiPlanet.toFixed(0)}) against the best eclipse by a companion ${fit.k.toFixed(2)} times the eclipsed star (chi-squared ${fit.chi.toFixed(0)}), over the four TESS transits`}
        />
      </span>
    </span>
  )
}
