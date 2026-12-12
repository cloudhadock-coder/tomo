import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { api, sessao, vigiarConsole } from "./comum";

const s = sessao("e2e-a11y");
const sino = (page: Page) => page.getByRole("banner").getByRole("button", { name: /^Promoções/ });
const painel = (page: Page) => page.getByRole("dialog", { name: "Promoções" });
const titulos = async (page: Page) => (await painel(page).getByRole("heading", { level: 3 }).allTextContents()).sort();
const interesses = (page: Page, interessesGeneros: string[], interessesAutores: string[]) => api(page, "PATCH", "/me/profile", { interessesGeneros, interessesAutores });

/** Nada passa da largura da tela, nem na página nem dentro do diálogo aberto. */
async function semRolagemHorizontal(page: Page, onde: string) {
  const sobras = await page.evaluate(() => {
    const largura = document.documentElement.clientWidth;
    const fora: string[] = [];
    if (document.documentElement.scrollWidth > largura) fora.push(`html: scrollWidth ${document.documentElement.scrollWidth} > ${largura}`);
    for (const d of document.querySelectorAll("dialog[open]")) if (d.scrollWidth > d.clientWidth) fora.push(`dialog: scrollWidth ${d.scrollWidth} > ${d.clientWidth}`);
    for (const el of document.querySelectorAll("body *")) {
      if (el.closest(".sr-only") || el.closest("dialog:not([open])") || !el.checkVisibility()) continue;
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > largura + 1 || r.left < -1)) fora.push(`${el.tagName} "${el.textContent?.trim().slice(0, 30)}" [${Math.round(r.left)}, ${Math.round(r.right)}] de ${largura}`);
    }
    return fora;
  });
  expect.soft(sobras, onde).toEqual([]);
}

/** Reprova só violação crítica; as demais saem no log. */
async function axe(page: Page, alvo: string, onde: string) {
  const { violations } = await new AxeBuilder({ page }).include(alvo).analyze();
  const resumo = violations.map((v) => `${v.impact} ${v.id} (${v.nodes.length}): ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
  console.log(`[axe] ${onde}: ${resumo.length ? `\n  ${resumo.join("\n  ")}` : "sem violações"}`);
  expect.soft(violations.filter((v) => v.impact === "critical").map((v) => v.id), onde).toEqual([]);
}

test.describe("sininho, teclado, tema e acessibilidade", () => {
  let erros: string[] = [];
  test.beforeEach(async ({ page }) => {
    erros = [];
    vigiarConsole(page, erros, /status of (401|500)/);
    // capas das promoções vêm da Open Library: a suíte não depende de rede externa
    await page.route("https://covers.openlibrary.org/**", (r) => r.fulfill({ path: "apps/web/public/apple-touch-icon.png" }));
    await s.entrar(page);
  });
  test.afterEach(() => expect(erros).toEqual([]));

  test("sininho sem interesses mostra o estado vazio com atalho para o perfil", async ({ page }) => {
    await page.goto("/painel");
    await expect(sino(page)).toHaveAccessibleName("Promoções: 0 não lidas");
    await sino(page).click();
    await expect(painel(page).getByText("Nenhuma promoção")).toBeVisible();
    await painel(page).getByRole("link", { name: "Definir interesses no Perfil" }).click();
    await expect(page).toHaveURL(/\/perfil$/);
    await expect(painel(page)).toBeHidden();
  });

  test("filtra por interesses (sem acento/caixa) e atualiza quando eles mudam", async ({ page }) => {
    await page.goto("/perfil");
    await page.getByLabel("Gêneros de interesse").fill("FANTASIA");
    await page.getByRole("button", { name: "Salvar perfil" }).click();
    await expect(page.getByText("Perfil salvo.")).toBeVisible();
    await expect(sino(page)).toHaveAccessibleName("Promoções: 1 não lida"); // sem recarregar a página
    await sino(page).click();
    await expect(painel(page).getByRole("heading", { level: 3 })).toHaveCount(1);
    expect(await titulos(page)).toEqual(["O Hobbit"]);
    await page.keyboard.press("Escape");

    await interesses(page, ["ficcao cientifica"], ["machado de assis"]);
    await page.reload();
    await expect(sino(page)).toHaveAccessibleName("Promoções: 3 não lidas");
    await sino(page).click();
    expect(await titulos(page)).toEqual(["1984", "Dom Casmurro", "Memórias Póstumas de Brás Cubas"]);
    await expect(painel(page).getByRole("link", { name: /abre em nova aba/ }).first()).toHaveAttribute("rel", "noopener noreferrer sponsored");
  });

  test("marcar uma e todas como lidas atualiza o contador e persiste", async ({ page }) => {
    await interesses(page, ["ficção científica"], ["Machado de Assis"]);
    await page.goto("/painel");
    await sino(page).click();
    await painel(page).getByRole("button", { name: "Marcar como lida: Dom Casmurro" }).click();
    await expect(painel(page).getByRole("status").filter({ hasText: "Marcada como lida." })).toBeVisible();
    await expect(painel(page).getByRole("button", { name: "Marcar como lida: Dom Casmurro" })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(sino(page)).toHaveAccessibleName("Promoções: 2 não lidas");
    await expect(sino(page)).toHaveText("2");
    await page.reload();
    await expect(sino(page)).toHaveAccessibleName("Promoções: 2 não lidas");

    await sino(page).click();
    await painel(page).getByRole("button", { name: "Marcar todas como lidas" }).click();
    await expect(painel(page).getByRole("status").filter({ hasText: "Todas marcadas como lidas." })).toBeVisible();
    await expect(painel(page).getByText("Nova", { exact: true })).toHaveCount(0);
    await painel(page).getByRole("button", { name: "Fechar", exact: true }).click();
    await expect(sino(page)).toHaveAccessibleName("Promoções: 0 não lidas");
    await expect(sino(page)).toHaveText(""); // sem selo quando não há nada novo
    await page.reload();
    await expect(sino(page)).toHaveAccessibleName("Promoções: 0 não lidas");
  });

  test("falha ao listar ou marcar aparece no painel", async ({ page }) => {
    await interesses(page, ["fantasia"], []);
    const falha = { status: 500, json: { erro: "INTERNO", mensagem: "Falha simulada." } };
    await page.route("**/api/promocoes", (r) => r.fulfill(falha));
    await page.goto("/painel");
    await sino(page).click();
    await expect(painel(page).getByRole("alert")).toContainText("Não foi possível carregar as promoções");
    await page.unroute("**/api/promocoes");
    await painel(page).getByRole("button", { name: "Tentar de novo" }).click();
    await expect(painel(page).getByRole("heading", { name: "O Hobbit" })).toBeVisible();

    await page.route("**/api/promocoes/*/lida", (r) => r.fulfill(falha));
    await painel(page).getByRole("button", { name: /Marcar como lida: O Hobbit/ }).click();
    await expect(painel(page).getByRole("alert")).toContainText("Falha simulada.");
    await expect(painel(page).getByText("Nova", { exact: true })).toBeVisible();
  });

  test("teclado: abrir, navegar, marcar e fechar com Esc devolvendo o foco", async ({ page }) => {
    await interesses(page, ["fantasia"], ["Agatha Christie"]);
    await page.goto("/painel");
    await expect(sino(page)).toHaveAccessibleName("Promoções: 2 não lidas");
    for (let i = 0; i < 30 && !(await sino(page).evaluate((b) => b === document.activeElement)); i++) await page.keyboard.press("Tab");
    await expect(sino(page)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(painel(page).getByRole("listitem").first()).toBeVisible();
    expect(await page.evaluate(() => !!document.activeElement?.closest("dialog[open]"))).toBe(true);
    expect(await page.evaluate(() => document.activeElement!.textContent!.trim()), "foco ao abrir num elemento vazio").not.toBe("");

    // o foco nunca vai para a página atrás do diálogo modal
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest("dialog[open]"))).toBe(true);
    }
    await painel(page).getByRole("button", { name: /Marcar como lida: O Hobbit/ }).focus();
    await page.keyboard.press("Enter");
    await expect(painel(page).getByText("Marcada como lida.")).toBeFocused(); // o botão sumiu: o foco não pode cair fora
    await page.keyboard.press("Escape");
    await expect(painel(page)).toBeHidden();
    await expect(sino(page)).toBeFocused();
    await page.keyboard.press("Space");
    await expect(painel(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sino(page)).toBeFocused();
  });

  test("alternar modo escuro muda as cores e persiste", async ({ page }) => {
    await api(page, "PATCH", "/me/profile", { tema: "light" });
    await page.goto("/perfil");
    const fundo = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await expect(page.getByLabel("Tema")).toHaveValue("light");
    const claro = await fundo();
    await page.getByLabel("Tema").selectOption("dark");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(await fundo()).not.toBe(claro);
    await expect(page.getByText("Tema salvo.")).toBeVisible();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByLabel("Tema").selectOption("light");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    expect(await fundo()).toBe(claro);
  });

  const CASOS = [
    { caso: "dados comuns", nome: "Maria Fernanda de Albuquerque", bio: "Leio no ônibus todos os dias. ".repeat(10), genero: "Literatura brasileira", titulo: "Memórias Póstumas de Brás Cubas", resenha: "Gostei muito. ".repeat(20) },
    { caso: "textos longos sem espaço", nome: "Maximiliano".repeat(7), bio: "a".repeat(500), genero: "g".repeat(80), titulo: "Pneumoultramicroscopicossilicovulcanoconiose", resenha: "r".repeat(300) },
  ];
  for (const c of CASOS) test(`360 px, tema escuro, alto contraste e fonte muito grande: sem rolagem horizontal (${c.caso})`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.addInitScript(() => { localStorage.setItem("tomo.contraste", "1"); localStorage.setItem("tomo.fonte", "xl"); });
    await api(page, "PATCH", "/me/profile", { tema: "dark", nome: c.nome, bio: c.bio.trim(), interessesGeneros: ["fantasia", c.genero], interessesAutores: ["Machado de Assis", "Agatha Christie"] });
    for (const antigo of (await api(page, "GET", "/books?limit=100")).itens) await api(page, "DELETE", `/books/${antigo.id}`);
    const livro = await api(page, "POST", "/books", { titulo: c.titulo, autores: ["Machado de Assis"], status: "READING", totalPaginas: 100000 });
    await api(page, "PUT", `/books/${livro.id}/review`, { nota: 4, texto: c.resenha });

    for (const rota of ["/perfil", "/painel", "/biblioteca", `/livro/${livro.id}`]) {
      await page.goto(rota);
      const html = page.locator("html");
      await expect(html).toHaveAttribute("data-theme", "dark");
      await expect(html).toHaveAttribute("data-contrast", "high");
      await expect(html).toHaveAttribute("data-font", "xl");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.waitForLoadState("networkidle");
      await semRolagemHorizontal(page, rota);
    }
    await sino(page).click();
    await expect(painel(page).getByRole("listitem").first()).toBeVisible();
    await semRolagemHorizontal(page, "painel do sininho");
  });

  for (const tema of ["light", "dark"] as const) for (const contraste of [false, true]) {
    const caso = contraste ? `${tema}, alto contraste` : tema;
    test(`axe: perfil, cabeçalho e painel do sininho (${caso})`, async ({ page }) => {
      if (contraste) await page.addInitScript(() => localStorage.setItem("tomo.contraste", "1"));
      await api(page, "PATCH", "/me/profile", { tema, nome: "Ana Leitora", bio: "Leio.", interessesGeneros: ["fantasia"], interessesAutores: ["Machado de Assis"] });
      await page.goto("/perfil");
      await expect(page.locator("html")).toHaveAttribute("data-theme", tema);
      if (contraste) await expect(page.locator("html")).toHaveAttribute("data-contrast", "high");
      await expect(page.getByLabel("Nome", { exact: true })).toBeVisible();
      await expect(sino(page)).toHaveAccessibleName(/não lida/);
      await axe(page, "body", `perfil ${caso}`);
      await axe(page, "header", `cabeçalho ${caso}`);
      await sino(page).click();
      await expect(painel(page).getByRole("listitem").first()).toBeVisible();
      await axe(page, "dialog[open]", `painel do sininho ${caso}`);
    });
  }
});
