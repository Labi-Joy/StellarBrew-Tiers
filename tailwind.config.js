/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        brew: {
          bg: '#0b0d12',
          panel: '#12151c',
          line: '#1f2430',
          accent: '#f5a524',
          accent2: '#7c3aed',
          text: '#e6e8ee',
          muted: '#8a8f9c',
          success: '#22c55e',
          error: '#ef4444',
          warn: '#eab308',
        },
        tier: {
          espresso: '#a76436',
          latte: '#d9b899',
          bottomless: '#f5a524',
        },
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(245,165,36,.25), 0 8px 40px -10px rgba(245,165,36,.45)',
      },
      keyframes: {
        slideIn: {
          '0%': { opacity: '0', transform: 'translateY(-8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseDot: {
          '0%, 100%': { opacity: '0.5' },
          '50%': { opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        slideIn: 'slideIn 0.35s ease-out',
        pulseDot: 'pulseDot 1.5s ease-in-out infinite',
        shimmer: 'shimmer 1.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
