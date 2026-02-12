/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        tomato: "#E63946",
        cheese: "#FFB703",
        smoke: "#F1FAEE",
        charcoal: "#1D3557",
        leaf: "#2A9D8F",
      },
    },
  },
  plugins: [],
}