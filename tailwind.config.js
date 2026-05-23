/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/renderer/**/*.{ts,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'pi-surface': 'var(--pi-surface)',
        'pi-surface-alt': 'var(--pi-surface-alt)',
        'pi-text': 'var(--pi-text)',
        'pi-text-muted': 'var(--pi-text-muted)',
        'pi-accent': 'var(--pi-accent)',
        'pi-border': 'var(--pi-border)',
      },
    },
  },
  plugins: [],
}
