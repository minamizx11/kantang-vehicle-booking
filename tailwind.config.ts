import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // ใช้ RGB channel triplets เพื่อให้ opacity modifier (เช่น bg-matte-canvas/60, ring-matte-accent/60) ทำงานได้จริงทั้งระบบ
        matte: {
          canvas: 'rgb(var(--matte-canvas-rgb) / <alpha-value>)',
          surface: 'rgb(var(--matte-surface-rgb) / <alpha-value>)',
          elevated: 'rgb(var(--matte-elevated-rgb) / <alpha-value>)',
          border: 'rgb(var(--matte-border-rgb) / <alpha-value>)',
          'border-hover': 'rgb(var(--matte-border-hover-rgb) / <alpha-value>)',
          'text-primary': 'rgb(var(--matte-text-primary-rgb) / <alpha-value>)',
          'text-secondary': 'rgb(var(--matte-text-secondary-rgb) / <alpha-value>)',
          'text-muted': 'rgb(var(--matte-text-muted-rgb) / <alpha-value>)',
          brand: 'rgb(var(--matte-brand-rgb) / <alpha-value>)',
          'brand-hover': 'rgb(var(--matte-brand-hover-rgb) / <alpha-value>)',
          gold: 'rgb(var(--matte-gold-rgb) / <alpha-value>)',
          'gold-hover': 'rgb(var(--matte-gold-hover-rgb) / <alpha-value>)',
          accent: 'rgb(var(--matte-accent-rgb) / <alpha-value>)',
          'accent-hover': 'rgb(var(--matte-accent-hover-rgb) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans Thai"', '"Inter"', 'system-ui', 'sans-serif'],
        inter: ['"Inter"', '"IBM Plex Sans Thai"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'modal-in': {
          from: { opacity: '0', transform: 'translateY(10px) scale(0.985)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'status-pulse': {
          '0%, 100%': { boxShadow: '0 0 0 0 var(--pulse-color, rgba(245, 158, 11, 0.55))' },
          '50%': { boxShadow: '0 0 0 5px rgba(245, 158, 11, 0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 180ms ease-out',
        'modal-in': 'modal-in 220ms ease-out',
        'toast-in': 'toast-in 220ms ease-out',
        'status-pulse': 'status-pulse 2.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
