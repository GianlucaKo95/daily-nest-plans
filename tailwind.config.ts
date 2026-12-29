import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    screens: {
      sm: "640px",
      md: "768px",
      // Upright screens keep the bar at the bottom, however wide they are
      lg: { raw: "(min-width: 1024px) and (min-aspect-ratio: 1/1)" },
      xl: { raw: "(min-width: 1280px) and (min-aspect-ratio: 1/1)" },
    },
    extend: {
      fontFamily: {
        sans: ['"Figtree Variable"', "system-ui", "sans-serif"],
        hand: ["Caveat", "cursive"],
      },
      colors: {
        background: token("background"),
        card: token("card"),
        muted: { DEFAULT: token("muted"), foreground: token("muted-foreground") },
        foreground: token("foreground"),
        soft: token("soft-foreground"),
        line: token("line"),
        primary: { DEFAULT: token("primary"), foreground: token("primary-foreground") },
        destructive: { DEFAULT: token("destructive"), foreground: token("destructive-foreground") },
        success: token("success"),
      },
      borderRadius: { sm: "4px", md: "6px", lg: "10px", xl: "14px", "2xl": "18px" },
      boxShadow: { card: "var(--shadow)", float: "var(--shadow-float)" },
      transitionTimingFunction: { DEFAULT: "var(--ease)" },
      transitionDuration: { DEFAULT: "140ms" },
      keyframes: {
        rise: { from: { opacity: "0", transform: "translateY(6px)" }, to: { opacity: "1", transform: "none" } },
      },
      animation: { rise: "rise 240ms var(--ease)" },
    },
  },
  plugins: [animate],
} satisfies Config;
