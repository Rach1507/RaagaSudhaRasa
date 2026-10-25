// One source of truth for colour and type (Organic design system, see
// design_handoff_kolam_home/README.md). TypeScript reads these directly
// (Cytoscape stylesheet, SVG attributes); the DOM reads the same values as
// CSS variables injected by installTokens().
import type { Progress } from '../../shared/focusModel'

export const COLOR = {
  ground: '#f5ead8',
  surface: '#ebddc5',
  text: '#201e1d',
  // chalk family (accent 900 → 400)
  ink: '#402310',
  chalk: '#643312',
  dust: '#8c491a',
  pressed: '#b2622d',
  accent: '#c67139',
  selected: '#d67f48',
  trail: '#f6a06b',
  pulse: '#ffc6a5',
  tint: '#ffe1d0',
  tintLight: '#fff2eb',
  // sage (accent-2) for "learnt"
  sage: '#7a8a5e',
  sage200: '#e1eecc',
  sage400: '#aebf92',
  sage500: '#8fa073',
  sage800: '#3d472b',
  neutral100: '#f9f4ed',
  neutral200: '#eee7db',
  neutral300: '#dcd3c4',
  neutral400: '#c0b6a5',
  neutral500: '#a19786',
  neutral600: '#82796a',
  neutral700: '#645c50',
  neutral800: '#474238',
  neutral900: '#2e2b25',
} as const

// Progress colouring: unknown = paper, familiar = terracotta, learnt = sage.
export const PROGRESS_FILL: Record<Progress, string> = { gray: COLOR.neutral300, amber: COLOR.trail, green: COLOR.sage400 }
export const PROGRESS_HALO: Record<Progress, string> = { gray: COLOR.neutral200, amber: COLOR.tint, green: COLOR.sage200 }
export const PROGRESS_LABEL: Record<Progress, string> = { gray: COLOR.dust, amber: COLOR.dust, green: COLOR.sage800 }

export const FONT = {
  heading: "'Caprasimo', system-ui, serif",
  body: "'Figtree', system-ui, sans-serif",
  hand: "'Caveat', cursive",
} as const

// Cytoscape rejects quoted font-family strings (see DECISIONS.md freestyle).
export const CY_FONT = { heading: 'Caprasimo, serif', body: 'Figtree, sans-serif', hand: 'Caveat, cursive' } as const

export const SHADOW = {
  sm: '0 1px 2px rgba(46, 43, 37, 0.14)',
  md: '0 3px 10px rgba(46, 43, 37, 0.16)',
  lg: '0 12px 32px rgba(46, 43, 37, 0.22)',
} as const

export const RADIUS = { sm: 8, md: 16, lg: 28, panel: 34, pill: 999 } as const

// The faces the first Cytoscape draw must not race: it rasterises labels once.
export const FONT_FACES = ['400 16px Caprasimo', '400 16px Figtree', '600 16px Figtree', '500 16px Caveat', '600 16px Caveat']

export async function fontsLoaded(): Promise<void> {
  try {
    await Promise.all(FONT_FACES.map((face) => document.fonts.load(face)))
  } catch {
    // A blocked font CDN must not block the app; the fallback faces draw instead.
  }
  await document.fonts.ready
}

const TOKEN_STYLE_ID = 'organic-tokens'

export function installTokens(): void {
  if (document.getElementById(TOKEN_STYLE_ID)) return
  const style = document.createElement('style')
  style.id = TOKEN_STYLE_ID
  const vars = Object.entries(COLOR)
    .map(([k, v]) => `--c-${k}: ${v};`)
    .join(' ')
  style.textContent = `
    :root { ${vars} --font-heading: ${FONT.heading}; --font-body: ${FONT.body}; --font-hand: ${FONT.hand}; --shadow-sm: ${SHADOW.sm}; --shadow-md: ${SHADOW.md}; --shadow-lg: ${SHADOW.lg}; }
    html, body { margin: 0; height: 100%; overflow: hidden; }
    body { background: radial-gradient(ellipse at 60% 50%, var(--c-neutral100) 0%, transparent 60%), var(--c-ground); color: var(--c-text); font-family: var(--font-body); font-size: 15px; line-height: 1.45; }
    h1, h2, h3, .heading { font-family: var(--font-heading); font-weight: 400; }
    .hand { font-family: var(--font-hand); font-weight: 600; }
    input::placeholder { color: var(--c-neutral500); }
    ::selection { background: rgba(198, 113, 57, 0.3); }
    .focus-link:hover, .result:hover { background: var(--c-tintLight); }
    @keyframes kdraw { to { stroke-dashoffset: 0; } }
    @keyframes kpop { 0% { opacity: 0; transform: scale(0); } 70% { opacity: 1; transform: scale(1.4); } 100% { opacity: 1; transform: scale(1); } }
    @keyframes settle { 0% { opacity: 0; transform: translate(-50%, -50%) translateY(6px); } 100% { opacity: 1; transform: translate(-50%, -50%) translateY(0); } }
    @keyframes padin { 0% { opacity: 0; transform: translate(-50%, -50%) scale(0.9); } 100% { opacity: 1; transform: translate(-50%, -50%) scale(1); } }
    @keyframes settle-up { 0% { opacity: 0; transform: translateY(6px); } 100% { opacity: 1; transform: translateY(0); } }
    @keyframes travel { 0% { offset-distance: 0%; opacity: 0; } 8% { opacity: 1; } 92% { opacity: 1; } 100% { offset-distance: 100%; opacity: 0; } }
    @keyframes pulse { 0% { box-shadow: 0 0 0 0 var(--c-pulse); } 100% { box-shadow: 0 0 0 22px transparent; } }
    @keyframes sway { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }
  `
  document.head.appendChild(style)
}
