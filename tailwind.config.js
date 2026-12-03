/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,html}'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Playfair Display', 'Georgia', 'serif']
      },
      colors: {
        alabaster: '#f8f7f4',
        navy: {
          DEFAULT: '#0f2a44',
          dark: '#091b2e',
          light: '#1d4368'
        },
        terracotta: {
          DEFAULT: '#d95d39',
          dark: '#b84828',
          soft: '#fdf0ec'
        }
      }
    }
  },
  plugins: []
};
