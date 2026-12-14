import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        // "Graphite + lake blue": cool graphite neutrals with one primary hue,
        // taken from the blue dot of the logo. The other logo colours only
        // appear as small dots (tags, task state), never as large fills.
        ink: {
          DEFAULT: '#0F1729',
          muted: '#3A4356',
          soft: '#687286',
          faint: '#9AA2B1',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          soft: '#F8F9FB',
          softer: '#F6F7F9',
          sunken: '#EEF0F3',
        },
        border: {
          DEFAULT: '#E3E6EB',
          faint: '#ECEEF2',
        },
        paper: {
          DEFAULT: '#FFFFFF',
          2: '#F3F5F8',
          3: '#E9ECF1',
        },
        line: {
          DEFAULT: '#E3E6EB',
          strong: '#C9CED8',
        },
        // Primary actions (white text passes WCAG AA).
        strong: {
          DEFAULT: '#2B5FD9',
          2: '#2350BC',
        },
        // Mentions and live state share the primary hue instead of a second colour.
        signal: {
          DEFAULT: '#2B5FD9',
          text: '#2350BC',
          bg: '#F3F6FE',
        },
        accent: {
          DEFAULT: '#2B5FD9',
          tint: '#EDF2FD',
          'tint-border': '#C9D7F7',
          deep: '#2350BC',
        },
      },
      letterSpacing: {
        tight: '-0.011em',
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,0.04), 0 1px 3px rgba(16,24,40,0.06)',
      },
    },
  },
  plugins: [],
} satisfies Config;
