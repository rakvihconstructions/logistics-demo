import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#101F36",
          50: "#EEF2F7",
          100: "#D5DFEC",
          200: "#ABBFD9",
          300: "#7E9BC2",
          400: "#4F75A8",
          500: "#2C5282",
          600: "#1C3559",
          700: "#152946",
          800: "#101F36",
          900: "#0B1628",
          950: "#070F1C",
        },
        brand: {
          orange: "#F28C28",
          "orange-hover": "#DC7614",
          "orange-light": "#FFF3E6",
          bg: "#EAF0F6",
          surface: "#F4F7FA",
        },
      },
      fontFamily: {
        sans: ["'Manrope Variable'", "Manrope", "system-ui", "-apple-system", "sans-serif"],
      },
      boxShadow: {
        card: "0 2px 12px -2px rgba(16, 31, 54, 0.06), 0 1px 3px 0 rgba(16, 31, 54, 0.04)",
        "card-hover": "0 10px 28px -6px rgba(16, 31, 54, 0.12), 0 4px 10px -2px rgba(16, 31, 54, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
