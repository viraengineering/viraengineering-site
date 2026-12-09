const animate = require("tailwindcss-animate");

// Design tokens.
// CommonJS on purpose: under Node 24 the dev server cannot reload an ESM
// Tailwind config without a restart, and it can reload this one.
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      opacity: Object.fromEntries(Array.from({ length: 101 }, (_, i) => [i, `${i / 100}`])),
      maxWidth: {
        page: "90rem",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        // Square corners: these three names resolve to 0 so a class that uses them cannot round a corner.
        card: "0px",
        inner: "0px",
        marker: "0px",
      },
      colors: {
        navy: {
          DEFAULT: "#0B2842",
          deep: "#071C30",
          night: "#041423",
        },
        mist: {
          DEFAULT: "#F6F8FB",
          2: "#EEF3F8",
          3: "#E2EAF3",
        },
        line: "#D7DEE5",
        slate: "#4E5E74",
        meta: "#647185",
        // The amber of the Vira mark. `led` is the lit amber of a road sign, used only inside the tunnel demo.
        signal: {
          DEFAULT: "#DC922A",
          led: "#FFB829",
        },
        // The charcoal of the logo.
        ink: "#181818",
        go: { DEFAULT: "#1E9E5A", bright: "#2BD17E" },
        stop: { DEFAULT: "#D63A44", bright: "#FF4D57" },
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        chart: {
          1: "hsl(var(--chart-1))",
          2: "hsl(var(--chart-2))",
          3: "hsl(var(--chart-3))",
          4: "hsl(var(--chart-4))",
          5: "hsl(var(--chart-5))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      fontFamily: {
        sans: ["var(--font-body)"],
        heading: ["var(--font-heading)"],
        body: ["var(--font-body)"],
        display: ["var(--font-display)"],
        mono: ["var(--font-mono)"],
      },
      fontSize: {
        display: ["clamp(2.5rem, 5.6vw + 0.6rem, 5.375rem)", { lineHeight: "1", letterSpacing: "-0.03em" }],
        h1: ["clamp(2.25rem, 4.2vw + 0.5rem, 4.5rem)", { lineHeight: "1.02", letterSpacing: "-0.03em" }],
        h2: ["clamp(2rem, 3.4vw + 0.6rem, 3.75rem)", { lineHeight: "1.04", letterSpacing: "-0.025em" }],
        h3: ["clamp(1.75rem, 2.2vw + 0.6rem, 2.75rem)", { lineHeight: "1.06", letterSpacing: "-0.02em" }],
        h4: ["clamp(1.375rem, 1vw + 0.9rem, 1.75rem)", { lineHeight: "1.12", letterSpacing: "-0.015em" }],
        h5: ["clamp(1.25rem, 0.4vw + 1.05rem, 1.375rem)", { lineHeight: "1.2", letterSpacing: "-0.01em" }],
        // The lede beside the home headline, as tall as the headline and its actions on wide screens.
        lede: ["clamp(1.125rem, 0.95vw + 0.6rem, 1.45rem)", { lineHeight: "1.45" }],
        "body-l": ["clamp(1.125rem, 0.4vw + 0.95rem, 1.25rem)", { lineHeight: "1.45" }],
        body: ["clamp(1rem, 0.2vw + 0.95rem, 1.0625rem)", { lineHeight: "1.55" }],
        "body-s": ["0.875rem", { lineHeight: "1.5" }],
        note: ["0.75rem", { lineHeight: "1.4" }],
      },
      transitionTimingFunction: {
        entrance: "cubic-bezier(0.2, 0, 0, 1)",
        sine: "cubic-bezier(0.37, 0, 0.63, 1)",
        out: "cubic-bezier(0.22, 1, 0.36, 1)",
        exit: "cubic-bezier(0.55, 0, 1, 0.45)",
      },
      transitionDuration: {
        fast: "150ms",
        normal: "250ms",
        slow: "500ms",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [animate],
};
