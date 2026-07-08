/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      colors: {
        paper: '#F7F8F7',
        ink: '#14171A',
        muted: '#6B7280',
        'border-soft': '#EEF0F0',
        safe: { DEFAULT: '#16A34A', tint: '#E7F8ED', text: '#245c3d' },
        watch: { DEFAULT: '#D97706', tint: '#FDF1E0', text: '#8f5b0a' },
        critical: { DEFAULT: '#DC2626', tint: '#FDE8E8', text: '#8e2c2c' },
        accent: '#3B5BDB',
      },
      boxShadow: {
        card: '0 1px 2px rgba(20,23,26,0.04), 0 1px 8px rgba(20,23,26,0.04)',
        hover: '0 4px 16px rgba(20,23,26,0.08)',
        modal: '0 8px 40px rgba(20,23,26,0.18)',
      },
      borderRadius: {
        card: '12px',
      },
    },
  },
  plugins: [],
};
