// Deterministic "hand jitter": same id + salt always gives the same wobble, so
// the drawing looks freehand but doesn't reshuffle on every reload/re-render.
function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

export function jitter(id: string, salt: string, range: number): number {
  return (hash(`${id}:${salt}`) * 2 - 1) * range
}

export function pick<T>(id: string, salt: string, options: readonly T[]): T {
  return options[Math.floor(hash(`${id}:${salt}`) * options.length)]
}

export function rotateSvg(svg: string, degrees: number): string {
  return svg.replace(/<svg([^>]*)>([\s\S]*)<\/svg>/, (_, attrs, body) => `<svg${attrs}><g transform="rotate(${degrees.toFixed(1)} 50 50)">${body}</g></svg>`)
}

export function svgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

// Paper grain: SVG noise tiled as a background so flat fills stop looking flat.
export const PAPER_GRAIN = svgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.36 0 0 0 0 0.27 0 0 0 0 0.21 0 0 0 0.07 0"/></filter><rect width="200" height="200" filter="url(#g)"/></svg>`,
)
