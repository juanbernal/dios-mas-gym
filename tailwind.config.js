/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './*.tsx',
    './*.ts',
    './components/**/*.{ts,tsx}',
    './hooks/**/*.{ts,tsx}',
    './services/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        serif: ['Anton', 'Oswald', 'sans-serif'],
        pirata: ['"Pirata One"', 'system-ui'],
        mono: ['Oswald', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
