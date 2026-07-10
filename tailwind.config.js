/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)', 'serif'],
        sans: ['var(--font-sans)', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      colors: {
        sand: { 50: '#fbf3e1', 200: '#e9d2a3', 500: '#c89a5b', 700: '#8a5a25' },
        ember: '#ff6a2b',
        void: '#0a0908',
      },
    },
  },
  plugins: [],
};
