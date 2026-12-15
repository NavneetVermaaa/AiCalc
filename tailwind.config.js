/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"]
      },
      colors: {
        ink: '#070b0a',
        panel: '#0d1512',
        line: 'rgba(255,255,255,0.11)',
        accent: {
          light: '#78e3b2',
          DEFAULT: '#5ed29c',
          dark: '#35ad79',
        },
        mint: '#5ed29c',
        content: {
          primary: '#F8FAFC',
          muted: '#a8b8b0',
        },
        sky: '#45c6b2',
        amber: '#f59e0b',
      },
      boxShadow: {
        clean: "0 24px 70px rgba(0, 0, 0, 0.34)"
      }
    }
  },
  plugins: []
};

