import { expect, test, type Page } from "@playwright/test";
import { lerOtp } from "./otp";

export const ORIGEM = process.env.E2E_BASE_URL ?? "http://localhost:5173";

/** Login por OTP pela tela. */
export async function logar(page: Page, email: string) {
  await page.goto("/");
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel(/Li e aceito/).check();
  const inicio = Date.now();
  await page.getByRole("button", { name: /Receber código/ }).click();
  await expect(page.getByRole("heading", { name: "Digite o código" })).toBeVisible();
  await page.getByLabel("Código", { exact: true }).fill(await lerOtp(email, inicio - 2_000));
  await page.getByRole("button", { name: /^Entrar/ }).click();
  await expect(page).toHaveURL(/\/painel$/);
}

type Cookies = Awaited<ReturnType<ReturnType<Page["context"]>["cookies"]>>;

/** Um login por código por arquivo (a API limita os códigos por e-mail); depois reaproveita os cookies. */
export function sessao(prefixo: string) {
  const email = `${prefixo}-${Date.now()}@example.com`;
  let cookies: Cookies | null = null;
  return {
    email,
    async entrar(page: Page) {
      await folgaDeLimite(page);
      if (cookies) return void (await page.context().addCookies(cookies));
      await logar(page, email);
      cookies = await page.context().cookies();
      await api(page, "PATCH", "/me/profile", { tutorialVisto: true });
    },
  };
}

/** A API aceita 300 requisições por minuto por IP e a suíte inteira passa disso: espera a janela virar antes de começar o teste. */
async function folgaDeLimite(page: Page) {
  const h = (await page.request.get(`${ORIGEM}/api/me`)).headers();
  if (Number(h["x-ratelimit-remaining"] ?? 300) >= 180) return;
  const espera = (Number(h["x-ratelimit-reset"] ?? 60) + 1) * 1000;
  test.setTimeout(test.info().timeout + espera);
  await new Promise((r) => setTimeout(r, espera));
}

/** Prepara estado direto na API, com os cookies do contexto. */
export async function api(page: Page, method: string, path: string, data?: unknown) {
  const r = await page.request.fetch(`${ORIGEM}/api${path}`, { method, data, headers: { origin: ORIGEM } });
  expect(r.ok(), `${method} ${path} -> ${r.status()}`).toBeTruthy();
  return r.status() === 204 ? undefined : r.json();
}

/** Reprova o teste com erro de console (inclui CSP) ou exceção; `ignorar` lista as falhas que o próprio teste provoca. */
export function vigiarConsole(page: Page, erros: string[], ignorar: RegExp) {
  page.on("console", (m) => { if (m.type() === "error" && !ignorar.test(m.text())) erros.push(`console: ${m.text()}`); });
  page.on("pageerror", (e) => erros.push(`pageerror: ${e.message}`));
}
