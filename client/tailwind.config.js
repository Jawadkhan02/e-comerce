/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["'Cormorant Garamond'", "Georgia", "serif"],
        body: ["'Manrope'", "system-ui", "sans-serif"],
      },
      colors: {
        // Ink & ivory — the warm base of the luxury theme.
        ink: {
          950: "#17130C",
          900: "#211B10",
          800: "#32291A",
        },
        // Champagne gold — the accent used everywhere `emerald` was.
        gold: {
          600: "#8C6F3F",
          500: "#A8894E",
          400: "#C6A86A",
          300: "#D9C08C",
          200: "#E7D6AE",
          100: "#F2E7CD",
          50: "#FAF5E7",
        },
        // Remap the legacy green scale onto the gold/brass ramp so every page
        // re-themes consistently without touching each component.
        emerald: {
          50: "#FAF5E7",
          100: "#F2E7CD",
          200: "#E7D6AE",
          300: "#D9C08C",
          400: "#C6A86A",
          500: "#A8894E",
          600: "#8C6F3F",
          700: "#5A4A2A",
          800: "#3A2F1B",
          900: "#262013",
          950: "#17130C",
        },
        teal: {
          50: "#F8F2E2",
          100: "#EDE5CC",
          200: "#E0D2AC",
          300: "#CFBC88",
          400: "#B8A163",
          500: "#9C834C",
          600: "#7F6A3C",
          700: "#63512E",
          800: "#423621",
          900: "#2A2417",
          950: "#1D1910",
        },
        green: {
          50: "#FAF5E7",
          100: "#F2E7CD",
          200: "#E7D6AE",
          300: "#D9C08C",
          400: "#C6A86A",
          500: "#A8894E",
          600: "#8C6F3F",
          700: "#5A4A2A",
          800: "#3A2F1B",
          900: "#262013",
          950: "#17130C",
        },
      },
      animation: {
        float: "float 7s ease-in-out infinite",
        "float-slow": "float 10s ease-in-out infinite",
        shimmer: "shimmer 2.5s linear infinite",
        "spin-slow": "spin 8s linear infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-12px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      boxShadow: {
        glow: "0 0 40px -8px rgba(164,138,78,0.45)",
        "glow-sm": "0 0 20px -6px rgba(164,138,78,0.35)",
        hairline: "0 1px 0 rgba(23,19,12,0.08)",
      },
    },
  },
  plugins: [],
};
