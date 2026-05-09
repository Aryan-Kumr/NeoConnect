/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './features/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // ─── Surfaces ──────────────────────────────────────────────────────
        // Slightly warm-neutral instead of blue-tinted. Each level is
        // visibly distinct so depth is perceptible without shadows.
        bg: '#0b0b0f',
        surface: '#131319',
        'surface-alt': '#1a1a23',
        'surface-elevated': '#1f1f29',

        // ─── Borders ───────────────────────────────────────────────────────
        // Two levels: hairline (barely there) and bright (visible).
        border: '#22232c',
        'border-bright': '#2d2e38',

        // ─── Brand ─────────────────────────────────────────────────────────
        // Indigo replaces the neon mint. Same role (primary CTA, brand
        // mark, links) but reads as "professional tool" instead of
        // "AI-generated SaaS template".
        accent: '#5b6cff',
        'accent-hover': '#6f7eff',
        'accent-pressed': '#4a5af0',
        'accent-soft': 'rgba(91, 108, 255, 0.10)',
        'accent-ring': 'rgba(91, 108, 255, 0.25)',

        // ─── Status ────────────────────────────────────────────────────────
        // Slightly muted vs the previous saturated set — readable but not
        // shouting. Same hue families so existing badge styles still work.
        danger: '#e5484d',
        warn: '#e9a23b',
        info: '#5fa9f9',
        success: '#33b27b',

        // ─── Text ──────────────────────────────────────────────────────────
        // Primary is intentionally NOT pure white — looks softer, more
        // readable on dark backgrounds (Linear/Notion both do this).
        text: {
          primary: '#e6e7ea',
          secondary: '#b4b6bf',
          muted: '#8b8d97',
          faint: '#5a5c66',
        },
      },
      fontFamily: {
        // Inter is the de-facto SaaS font. Sora kept as fallback so any
        // remaining hard-coded references don't break.
        sans: ['Inter', 'Sora', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'Space Mono', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        // Slightly tighter type scale for product UI density.
        '2xs': ['10px', { lineHeight: '14px', letterSpacing: '0.04em' }],
      },
      letterSpacing: {
        // Narrower negative tracking on display text reads as "crafted".
        tightish: '-0.01em',
        crisp: '-0.02em',
      },
      boxShadow: {
        // Layered shadows for proper depth (no glows).
        // `crisp`     — modal / popover surfaces
        // `tactile`   — primary buttons (rest)
        // `tactile-h` — primary buttons (hover)
        // `card-lift` — login card elevation
        crisp: '0 1px 2px 0 rgba(0, 0, 0, 0.35), 0 4px 12px -4px rgba(0, 0, 0, 0.4)',
        tactile:
          'inset 0 1px 0 0 rgba(255, 255, 255, 0.08), 0 1px 2px 0 rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(91, 108, 255, 0.4)',
        'tactile-h':
          'inset 0 1px 0 0 rgba(255, 255, 255, 0.10), 0 2px 4px 0 rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(91, 108, 255, 0.5)',
        'card-lift':
          '0 1px 2px 0 rgba(0, 0, 0, 0.4), 0 12px 40px -8px rgba(0, 0, 0, 0.45)',
        'input-focus': '0 0 0 2px rgba(91, 108, 255, 0.25)',
      },
      transitionTimingFunction: {
        // Subtle ease-out used everywhere. Snappier than the default.
        snap: 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
    },
  },
  plugins: [],
}
