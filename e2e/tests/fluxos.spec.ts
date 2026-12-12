import { expect, test, type Page } from "@playwright/test";
import { lerOtp } from "./otp";

// Livro fixo no lugar da Open Library: a suíte não depende de rede externa.
const LIVRO = { openLibraryId: "OL1W", isbn: null, titulo: "Dom Casmurro", autores: ["Machado de Assis"], generos: [], capaUrl: null, paginas: 256 };
async function mockBusca(page: Page) {
  await page.route("**/api/search/books**", (r) => {
    const detalhe = new URL(r.request().url()).pathname.endsWith("/OL1W");
    return r.fulfill({ json: detalhe ? { ...LIVRO, descricao: null } : [LIVRO] });
  });
}

const email = `e2e-${Date.now()}@example.com`;

// A API limita a 5 códigos por e-mail na janela do OTP: faz o login por código uma vez e reaproveita os cookies nos demais testes.
let cookies: Awaited<ReturnType<ReturnType<Page["context"]>["cookies"]>> | null = null;

async function entrar(page: Page) {
  if (cookies) {
    await page.context().addCookies(cookies);
    await page.goto("/painel");
    await expect(page).toHaveURL(/\/painel$/);
    return;
  }
  await page.goto("/");
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  // sem aceite explícito não avança
  await page.getByRole("button", { name: /Receber código/ }).click();
  await expect(page.getByText("aceite a Política de Privacidade")).toBeVisible();
  await page.getByLabel(/Li e aceito/).check();
  const inicio = Date.now();
  await page.getByRole("button", { name: /Receber código/ }).click();
  await expect(page.getByRole("heading", { name: "Digite o código" })).toBeVisible();
  await page.getByLabel("Código", { exact: true }).fill(await lerOtp(email, inicio - 2_000));
  await page.getByRole("button", { name: /^Entrar/ }).click();
  await expect(page).toHaveURL(/\/painel$/);
  cookies = await page.context().cookies();
}

test.describe.serial("fluxos principais", () => {
  // 401 esperado: o app consulta a sessão antes do login. Qualquer outro erro de console (inclui violação de CSP) ou exceção da página reprova o teste.
  let erros: string[] = [];
  test.beforeEach(async ({ page }) => {
    erros = [];
    await mockBusca(page); // OL1W é falso: sem mock a página do livro levaria 404 da API real
    page.on("console", (m) => { if (m.type() === "error" && !/status of 401/.test(m.text())) erros.push(`console: ${m.text()}`); });
    page.on("pageerror", (e) => erros.push(`pageerror: ${e.message}`));
  });
  test.afterEach(() => expect(erros).toEqual([]));

  test("cadastro/login com OTP, tutorial e sessão persistida", async ({ page }) => {
    await entrar(page);
    // tutorial de primeiro acesso: pulável
    const tut = page.getByRole("dialog", { name: "Como o Tomo funciona" });
    await expect(tut).toBeVisible();
    // espera o PATCH que grava tutorialVisto antes de recarregar (senão a corrida reabre o tutorial)
    const salvo = page.waitForResponse((r) => r.request().method() === "PATCH" && r.url().includes("/api/"));
    await tut.getByRole("button", { name: "Pular" }).click();
    await salvo;
    await expect(tut).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Olá");
    // recarregar mantém a sessão e não reabre o tutorial
    await page.reload();
    await expect(page).toHaveURL(/\/painel$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("registrar livro: busca, adicionar e ver na biblioteca", async ({ page }) => {
    await entrar(page);
    await page.getByRole("link", { name: "Busca" }).click();
    await page.getByLabel(/Título, autor/).fill("Dom Casmurro");
    const primeiro = page.getByRole("listitem").filter({ hasText: "Dom Casmurro" }).first();
    await expect(primeiro).toBeVisible();
    await primeiro.getByRole("combobox").selectOption("READING");
    await primeiro.getByRole("button", { name: /Adicionar/ }).click();
    await expect(primeiro.getByText("Na estante")).toBeVisible();
    await page.getByRole("link", { name: "Biblioteca" }).click();
    await expect(page.getByRole("tab", { name: "Lendo", selected: true })).toBeVisible();
    await expect(page.getByRole("listitem").first()).toContainText(/Dom Casmurro/i);
  });

  test("cronômetro: iniciar, pausar, parar e ver sessão salva", async ({ page }) => {
    await entrar(page);
    await page.getByRole("link", { name: "Biblioteca" }).click();
    await page.getByRole("listitem").first().getByRole("link").first().click();
    await page.getByRole("button", { name: /Iniciar/ }).click();
    await expect(page.getByRole("status").filter({ hasText: "em andamento" })).toBeAttached();
    await page.waitForTimeout(2_100);
    await expect(page.getByRole("timer")).not.toHaveText("00:00:00");
    await page.getByRole("button", { name: /Pausar/ }).click();
    const parado = await page.getByRole("timer").textContent();
    await page.waitForTimeout(1_200);
    await expect(page.getByRole("timer")).toHaveText(parado!);
    // sessão em andamento aparece no painel
    await page.getByRole("link", { name: "Painel" }).click();
    await expect(page.getByRole("region", { name: "Sessão em andamento" })).toBeVisible();
    await page.getByRole("link", { name: "Abrir livro" }).click();
    await page.getByRole("button", { name: /Parar e salvar/ }).click();
    await expect(page.getByText(/Sessão de .* registrada/)).toBeVisible();
    await expect(page.getByRole("timer")).toHaveText("00:00:00");
  });

  test("registro manual de tempo", async ({ page }) => {
    await entrar(page);
    await page.getByRole("link", { name: "Biblioteca" }).click();
    await page.getByRole("listitem").first().getByRole("link").first().click();
    await page.getByLabel("Minutos").fill("25");
    await page.getByRole("button", { name: /Registrar$/ }).click();
    await expect(page.getByText("25 min registrados.")).toBeVisible();
  });

  test("onde comprar tem rel sponsored e aviso de afiliação", async ({ page }) => {
    await entrar(page);
    await page.getByRole("link", { name: "Biblioteca" }).click();
    await page.getByRole("listitem").first().getByRole("link").first().click();
    await expect(page.getByText("Links podem conter afiliação.")).toBeVisible();
    for (const a of await page.locator('a[target="_blank"][rel*="sponsored"]').all()) await expect(a).toHaveAttribute("rel", "noopener noreferrer sponsored");
  });

  test("LGPD: exportar dados e excluir a conta", async ({ page }) => {
    await entrar(page);
    await page.getByRole("link", { name: "Perfil" }).click();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: /Exportar meus dados/ }).click();
    expect((await download).suggestedFilename()).toMatch(/^tomo-dados-\d{4}-\d{2}-\d{2}\.json$/);
    await page.getByRole("button", { name: /Excluir minha conta/ }).click();
    const dlg = page.getByRole("dialog", { name: "Excluir conta?" });
    const confirmar = dlg.getByRole("button", { name: /Excluir para sempre/ });
    await expect(confirmar).toBeDisabled();
    await dlg.getByLabel(/Digite EXCLUIR/).fill("EXCLUIR");
    await confirmar.click();
    await expect(page).toHaveURL(/\/$/);
    // a sessão acabou: rota protegida volta para a landing
    await page.goto("/painel");
    await expect(page).toHaveURL(/\/$/);
  });
});
