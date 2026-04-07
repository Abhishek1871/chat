/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f4ff',
          100: '#d9e2ff',
          200: '#bac9ff',
          300: '#8ca6ff',
          400: '#547dff',
          500: '#2d5bff',
          600: '#1a3eff',
          700: '#142ed9',
          800: '#1628af',
          900: '#18298a',
          950: '#111853',
        },
      },
    },
  },
  plugins: [],
}
