/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'bg-primary': '#0f172a',
        'bg-secondary': '#1e293b',
        'srf': '#334155',
        'brd': '#475569',
        'brd-subtle': '#334155',
        'txt-primary': '#f8fafc',
        'txt-secondary': '#94a3b8',
        'txt-bright': '#ffffff',
        'accent-cyan': '#06b6d4',
        'accent-blue': '#3b82f6',
        'critical': '#ef4444',
        'high': '#f97316',
        'medium': '#eab308',
        'low': '#10b981',
      }
    },
  },
  plugins: [],
}
