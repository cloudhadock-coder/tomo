// Paleta única: brand/tokens.json. Nenhuma outra cor entra aqui.
const { color } = require("../../brand/tokens.json");
const plugin = require("tailwindcss/plugin");

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");
const v = (hex) => rgb(hex);
const { red, ink, yellow, neutral } = color;
const { paper, white } = neutral;

// Papéis semânticos por tema (canais RGB para aceitar opacidade). Contrastes: brand/CONTRASTE.md.
const temas = {
  ":root": { bg: paper, surface: white, fg: ink[900], muted: ink[500], line: ink[900], soft: ink[200], primary: red[500], "on-primary": white, link: red[600], accent: yellow[500], "on-accent": ink[900], shadow: ink[900], scrim: ink[900] },
  '[data-theme="dark"]': { bg: ink[900], surface: ink[800], fg: paper, muted: ink[200], line: paper, soft: ink[600], primary: red[500], "on-primary": white, link: yellow[400], accent: yellow[500], "on-accent": ink[900], shadow: ink[600] },
  '[data-contrast="high"]': { bg: white, surface: white, fg: ink[900], muted: ink[900], soft: ink[900], primary: red[700], link: red[700], shadow: ink[900], "--bw": "3px" },
  '[data-theme="dark"][data-contrast="high"]': { bg: ink[900], surface: ink[900], fg: white, muted: white, line: white, soft: white, primary: red[600], link: yellow[300], shadow: white, "--bw": "3px" },
};

module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      red, ink, yellow, paper, white,
      ...Object.fromEntries(["bg", "surface", "fg", "muted", "line", "soft", "primary", "on-primary", "link", "accent", "on-accent", "shadow"].map((k) => [k, `rgb(var(--${k}) / <alpha-value>)`])),
    },
    fontFamily: { sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"] },
    // Escala tipográfica: display, h1-h3, body, small
    fontSize: {
      small: ["0.8125rem", { lineHeight: "1.25rem" }],
      body: ["1rem", { lineHeight: "1.5rem" }],
      h3: ["1.25rem", { lineHeight: "1.75rem", fontWeight: "700" }],
      h2: ["1.625rem", { lineHeight: "2rem", fontWeight: "800", letterSpacing: "-0.01em" }],
      h1: ["2.25rem", { lineHeight: "2.5rem", fontWeight: "800", letterSpacing: "-0.02em" }],
      display: ["clamp(2.75rem, 9vw, 5.5rem)", { lineHeight: "1.04", fontWeight: "900", letterSpacing: "-0.035em" }],
    },
    borderWidth: { DEFAULT: "var(--bw, 2px)", 0: "0", 2: "2px", 4: "4px", 8: "8px" },
    extend: {
      boxShadow: { block: "0 4px 0 0 rgb(var(--shadow))", "block-lg": "6px 6px 0 0 rgb(var(--shadow))" },
      borderRadius: { DEFAULT: "2px", md: "4px" },
    },
  },
  plugins: [
    plugin(({ addBase }) =>
      addBase(Object.fromEntries(Object.entries(temas).map(([sel, vars]) => [sel, Object.fromEntries(Object.entries(vars).map(([k, val]) => (k.startsWith("--") ? [k, val] : [`--${k}`, v(val)])))]))),
    ),
  ],
};
