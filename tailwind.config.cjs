/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace']
      },
      colors: {
        nex: {
          bg: '#0B1020',
          sidebar: '#10182A',
          card: '#151F33',
          border: '#1E293B',
          primary: '#3B82F6',
          violet: '#8B5CF6',
          success: '#22C55E',
          warning: '#F59E0B',
          error: '#EF4444'
        }
      },
      borderRadius: {
        card: '14px'
      }
    }
  },
  plugins: []
};

