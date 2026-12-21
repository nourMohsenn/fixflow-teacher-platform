import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--bg-canvas) / <alpha-value>)',
        surface: {
          1: 'rgb(var(--bg-surface-1) / <alpha-value>)',
          2: 'rgb(var(--bg-surface-2) / <alpha-value>)',
          elevated: 'rgb(var(--bg-elevated) / <alpha-value>)',
        },
        line: {
          subtle: 'rgb(var(--border-subtle) / <alpha-value>)',
          strong: 'rgb(var(--border-strong) / <alpha-value>)',
        },
        ink: {
          primary: 'rgb(var(--text-primary) / <alpha-value>)',
          secondary: 'rgb(var(--text-secondary) / <alpha-value>)',
          muted: 'rgb(var(--text-muted) / <alpha-value>)',
        },
        indigoBrand: {
          DEFAULT: 'rgb(var(--brand-indigo) / <alpha-value>)',
          solid: 'rgb(var(--brand-indigo-solid) / <alpha-value>)',
          soft: 'var(--brand-indigo-soft)',
          fg: 'rgb(var(--brand-indigo-fg) / <alpha-value>)',
        },
        emeraldAction: {
          DEFAULT: 'rgb(var(--action-emerald) / <alpha-value>)',
          solid: 'rgb(var(--action-emerald-solid) / <alpha-value>)',
          soft: 'var(--action-emerald-soft)',
          fg: 'rgb(var(--action-emerald-fg) / <alpha-value>)',
        },
        goldPrestige: {
          DEFAULT: 'rgb(var(--prestige-gold) / <alpha-value>)',
          soft: 'var(--prestige-gold-soft)',
        },
        dangerSoft: {
          DEFAULT: 'rgb(var(--danger) / <alpha-value>)',
          soft: 'var(--danger-soft)',
        },
      },
      fontFamily: {
        sans: ['var(--font-cairo)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
