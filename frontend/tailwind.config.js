/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        obsidian: {
          canvas: '#0C0E12',
          panel: '#12151C',
          border: 'rgba(255, 255, 255, 0.07)',
          hover: '#191D26',
        },
        precision: {
          canvas: '#F8FAFC',
          panel: '#FFFFFF',
          border: '#E2E8F0',
          hover: '#F1F5F9',
        },
        signal: {
          dark: '#38BDF8',
          light: '#0284C7',
        },
        healthy: {
          dark: '#10B981',
          light: '#059669',
        },
        precursor: {
          dark: '#F59E0B',
          light: '#D97706',
        },
        breach: {
          dark: '#F43F5E',
          light: '#E11D48',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        'panel-dark': 'inset 0 1px 0 rgba(255, 255, 255, 0.05)',
        'panel-light': '0 1px 2px rgba(15, 23, 42, 0.04)',
      },
    },
  },
  plugins: [],
}
