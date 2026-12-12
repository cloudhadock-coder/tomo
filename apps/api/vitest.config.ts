import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // DATABASE_URL vem do .env da raiz; testes de rota são pulados sem ele
    env: { ...loadEnv("test", "../..", ""), NODE_ENV: "test", OTP_PEPPER: "pepper-de-teste-1234567890", ALLOWED_ORIGIN: "http://localhost:5173", SMTP_URL: "", AUTH_RATE_MAX: "1000" },
    fileParallelism: false,
    testTimeout: 20000,
  },
});
