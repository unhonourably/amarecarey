/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        sans: ["var(--font-sans)", "sans-serif"],
      },
      colors: {
        canvas: "#050806",
        ink: {
          50: "#F3F6F4",
          100: "#E2E8E4",
          200: "#B7C2BB",
          300: "#8A968E",
          400: "#667068",
          500: "#3C4741",
          600: "#1A2420",
          700: "#101614",
          800: "#080C0A",
          900: "#050806",
        },
        accent: {
          DEFAULT: "#A3A3A3",
          muted: "#6B6B6B",
        },
      },
      maxWidth: {
        reading: "42rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards",
        "fade-in": "fade-in 0.5s ease-out forwards",
      },
    },
  },
  plugins: [],
};
