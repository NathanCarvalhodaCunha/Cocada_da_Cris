/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./JS/**/*.js"],
  future: {
    hoverOnlyWhenSupported: true
  },
  theme: {
    fontFamily:{
      // Texto na fonte do próprio aparelho (Roboto no Android): não baixa nada
      'sans': ['system-ui', '-apple-system', 'Roboto', 'Segoe UI', 'sans-serif'],
      // Títulos e preços na mesma letra do logo
      'marca': ['Poppins', 'Poppins Reserva', 'system-ui', 'sans-serif']
    },
    extend: {
      // Cores tiradas do logo: o vermelho do nome, a casca e a polpa do coco
      colors:{
        'tijolo': { DEFAULT: '#AD312F', escuro: '#8B2523' },
        'casca': { DEFAULT: '#2E1D1B', clara: '#6B5250' },
        'polpa': { DEFAULT: '#FEF4F3', forte: '#F5DAD8' },
        'folha': { DEFAULT: '#12703A', escuro: '#0D592D' }
      }
    },
  },
  plugins: [],
}
