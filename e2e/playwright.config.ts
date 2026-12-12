import { defineConfig } from "@playwright/test";

// Roda contra o stack já de pé (docker compose up, ou `npm run dev`). Não sobe servidor.
// E2E_BASE_URL: padrão = Vite dev (5173). MAILPIT_URL: onde ler o e-mail com o OTP.
export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173", locale: "pt-BR", trace: "retain-on-failure" },
});
