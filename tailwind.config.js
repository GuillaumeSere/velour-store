/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "var(--canvas)",
        surface: "var(--surface)",
        sunk: "var(--surface-sunk)",
        ink: "var(--ink)",
        muted: "var(--ink-muted)",
        faint: "var(--ink-faint)",
        line: "var(--line)",
        brand: {
          DEFAULT: "var(--brand)",
          hover: "var(--brand-hover)",
          soft: "var(--brand-soft)",
          on: "var(--on-brand)",
        },
        signal: "var(--signal)",
        success: "var(--success)",
        warning: "var(--warning)",
      },
      fontFamily: {
        display: ["Geologica", "system-ui", "sans-serif"],
        sans: ["Geologica", "system-ui", "sans-serif"],
      },
      borderRadius: {
        DEFAULT: "var(--radius)",
        lg: "8px",
        xl: "14px",
      },
      fontSize: {
        label: ["0.8125rem", { lineHeight: "1.2", letterSpacing: "0.01em" }],
        body: ["1rem", { lineHeight: "1.55" }],
        lead: ["1.125rem", { lineHeight: "1.5" }],
        h3: ["1.25rem", { lineHeight: "1.25", letterSpacing: "-0.015em" }],
        h2: ["1.75rem", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
        h1: ["2.5rem", { lineHeight: "1.06", letterSpacing: "-0.02em" }],
        display: ["clamp(2.6rem, 6vw, 5rem)", { lineHeight: "1.02", letterSpacing: "-0.025em" }],
      },
      maxWidth: {
        shell: "1240px",
      },
      transitionTimingFunction: {
        theme: "cubic-bezier(0.22, 0.61, 0.36, 1)",
      },
    },
  },
  plugins: [],
};
