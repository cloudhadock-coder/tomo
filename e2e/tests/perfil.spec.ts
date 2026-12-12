import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { api, logar, ORIGEM, sessao, vigiarConsole } from "./comum";

const s = sessao("e2e-perfil");
const LIVRO = { titulo: "Dom Casmurro", autores: ["Machado de Assis"], generos: [], status: "READING" };
let livroCriado = false;

/** PNG com ruído (não comprime a quase nada), gerado no próprio navegador. */
async function png(page: Page, largura = 600, altura = 400) {
  const b64 = await page.evaluate(([w, h]) => {
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const ctx = c.getContext("2d")!, d = ctx.createImageData(w, h);
    for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : (i * 7919) % 251;
    ctx.putImageData(d, 0, 0);
    return c.toDataURL("image/png").split(",")[1];
  }, [largura, altura]);
  return { name: "eu.png", mimeType: "image/png", buffer: Buffer.from(b64, "base64") };
}

const campoFoto = (page: Page) => page.getByLabel("Foto", { exact: true });
const fotoNoCabecalho = (page: Page) => page.getByRole("banner").locator('img[src^="data:image/"]');
const chavesDeFoto = (page: Page) => page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith("tomo.foto.")));

async function esperarFoto(page: Page) {
  await expect(fotoNoCabecalho(page)).toBeVisible();
  await expect.poll(() => fotoNoCabecalho(page).evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
}

/** Navega pelas telas autenticadas sem recarregar e confere a foto em cada uma. */
async function fotoEmTodasAsTelas(page: Page) {
  const nav = page.getByRole("navigation", { name: "Principal" });
  for (const tela of ["Painel", "Biblioteca", "Busca", "Sugestões", "Perfil"]) {
    await nav.getByRole("link", { name: tela }).click();
    await esperarFoto(page);
  }
  await nav.getByRole("link", { name: "Biblioteca" }).click();
  await page.getByRole("link", { name: LIVRO.titulo }).first().click();
  await expect(page).toHaveURL(/\/livro\//);
  await esperarFoto(page);
}

test.describe("perfil e foto", () => {
  let erros: string[] = [];
  test.beforeEach(async ({ page }) => {
    erros = [];
    vigiarConsole(page, erros, /status of (401|500)|ERR_FAILED/); // 500 e falha de rede são provocados pelos testes de erro
    await s.entrar(page);
    if (!livroCriado) { await api(page, "POST", "/books", LIVRO); livroCriado = true; }
  });
  test.afterEach(() => expect(erros).toEqual([]));

  test("salvar nome, bio, meta, interesses e tema persiste após recarregar", async ({ page }) => {
    await page.goto("/perfil");
    await page.getByLabel("Nome", { exact: true }).fill("Ana Leitora");
    await page.getByLabel("Bio", { exact: true }).fill("Leio no ônibus.\nSegunda linha.");
    await page.getByLabel("Meta anual (livros)").fill("17");
    await page.getByLabel("Gêneros de interesse").fill("Fantasia, Romance");
    await page.getByLabel("Autores de interesse").fill("Machado de Assis");
    await page.getByRole("button", { name: "Salvar perfil" }).click();
    await expect(page.getByText("Perfil salvo.")).toBeVisible();
    await page.getByLabel("Tema").selectOption("dark");
    await expect(page.getByText("Tema salvo.")).toBeVisible();

    await page.evaluate(() => localStorage.clear()); // o que persiste tem de vir do servidor
    await page.reload();
    await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("Ana Leitora");
    await expect(page.getByLabel("Bio", { exact: true })).toHaveValue("Leio no ônibus.\nSegunda linha.");
    await expect(page.getByLabel("Meta anual (livros)")).toHaveValue("17");
    await expect(page.getByLabel("Gêneros de interesse")).toHaveValue("Fantasia, Romance");
    await expect(page.getByLabel("Autores de interesse")).toHaveValue("Machado de Assis");
    await expect(page.getByLabel("Tema")).toHaveValue("dark");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("banner")).toContainText("Ana Leitora");
  });

  test("erro de salvamento aparece na tela, sem falso sucesso, e permite tentar de novo", async ({ page }) => {
    await api(page, "PATCH", "/me/profile", { nome: "Antes", tema: "light" });
    await page.goto("/perfil");
    const falhar = (fn: Parameters<Page["route"]>[1]) => page.route("**/api/me/profile", (r, q) => (q.method() === "PATCH" ? fn(r, q) : r.continue()));
    const nome = page.getByLabel("Nome", { exact: true });
    const salvar = page.getByRole("button", { name: "Salvar perfil" });
    const alerta = (texto: string) => page.getByRole("alert").filter({ hasText: texto });

    await expect(nome).toHaveValue("Antes");
    await falhar((r) => r.fulfill({ status: 500, json: { erro: "INTERNO", mensagem: "Falha simulada no servidor." } }));
    await nome.fill("Depois");
    await salvar.click();
    await expect(alerta("Falha simulada no servidor.")).toBeVisible();
    await expect(page.getByText("Perfil salvo.")).toHaveCount(0);
    await expect(nome).toHaveValue("Depois"); // o que foi digitado não se perde

    await page.getByLabel("Tema").selectOption("dark");
    await expect(alerta("Falha simulada no servidor.")).toHaveCount(2);
    await expect(page.getByLabel("Tema")).toHaveValue("light");
    await expect(page.getByText("Tema salvo.")).toHaveCount(0);

    await page.unroute("**/api/me/profile");
    await falhar((r) => r.fulfill({ status: 500, contentType: "text/html", body: "<h1>erro</h1>" }));
    await salvar.click();
    await expect(alerta("Erro 500").first()).toBeVisible();

    await page.unroute("**/api/me/profile");
    await falhar((r) => r.abort());
    await salvar.click();
    await expect(alerta("Sem conexão").first()).toBeVisible();

    await page.unroute("**/api/me/profile");
    await salvar.click();
    await expect(page.getByText("Perfil salvo.")).toBeVisible();
    await page.reload();
    await expect(nome).toHaveValue("Depois");
  });

  test("valor inválido e falha ao carregar o perfil não são silenciosos", async ({ page }) => {
    await page.goto("/perfil");
    let patches = 0;
    page.on("request", (r) => { if (r.method() === "PATCH") patches++; });
    await page.getByLabel("Meta anual (livros)").fill("abc");
    await page.getByRole("button", { name: "Salvar perfil" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Nada foi salvo" })).toBeVisible();
    await expect(page.getByLabel("Meta anual (livros)")).toHaveAttribute("aria-invalid", "true");
    expect(patches).toBe(0);

    await page.route("**/api/me/profile", (r) => r.fulfill({ status: 500, json: { erro: "INTERNO", mensagem: "Falha simulada ao ler." } }));
    await page.reload();
    await expect(page.getByRole("alert").filter({ hasText: "Não foi possível carregar seu perfil" })).toBeVisible();
    await page.unroute("**/api/me/profile");
    await page.getByRole("button", { name: "Tentar de novo" }).click();
    await expect(page.getByLabel("Nome", { exact: true })).toBeVisible();
  });

  test("foto enviada aparece em todas as telas; nenhuma requisição carrega a imagem", async ({ page }) => {
    await page.goto("/perfil");
    await expect(campoFoto(page)).toBeVisible();
    await page.waitForLoadState("networkidle");
    const arquivo = await png(page);
    const enviadas: { method: string; url: string; corpo: Buffer | null; headers: string }[] = [];
    const quadros: string[] = [];
    page.context().on("request", (r) => { if (!r.url().startsWith("data:")) enviadas.push({ method: r.method(), url: r.url(), corpo: r.postDataBuffer(), headers: JSON.stringify(r.headers()) }); });
    page.on("websocket", (ws) => ws.on("framesent", (f) => quadros.push(String(f.payload))));

    await campoFoto(page).setInputFiles(arquivo);
    await expect(page.getByText("Foto atualizada.")).toBeVisible();
    await esperarFoto(page);
    expect(await fotoNoCabecalho(page).evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([256, 256]);
    await fotoEmTodasAsTelas(page);
    expect(enviadas.filter((r) => r.method !== "GET")).toEqual([]);

    // salvar o perfil com a foto na sessão também não pode levá-la junto
    await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Perfil" }).click();
    await page.getByRole("button", { name: "Salvar perfil" }).click();
    await expect(page.getByText("Perfil salvo.")).toBeVisible();
    await page.reload(); // recarregar a mesma aba mantém a foto
    await esperarFoto(page);

    const dataUrl = (await fotoNoCabecalho(page).getAttribute("src"))!;
    const agulhas = ["data:image", encodeURIComponent("data:image"), dataUrl.split(",")[1].slice(200, 264), arquivo.buffer.toString("base64").slice(200, 264), arquivo.buffer.subarray(40, 72).toString("latin1")];
    expect(enviadas.some((r) => r.method === "PATCH")).toBe(true); // a escuta está funcionando
    for (const r of enviadas) {
      const tudo = `${r.url}\n${r.headers}\n${r.corpo?.toString("latin1") ?? ""}`;
      for (const a of agulhas) expect(tudo.includes(a), `${r.method} ${r.url} contém a imagem`).toBe(false);
      expect(r.headers).not.toContain("multipart/");
      expect(r.corpo?.length ?? 0, `${r.method} ${r.url}`).toBeLessThan(2_000);
      // fora da própria origem, só o download das capas de livros (GET)
      if (new URL(r.url).origin !== new URL(ORIGEM).origin) expect(`${r.method} ${new URL(r.url).origin}`).toBe("GET https://covers.openlibrary.org");
    }
    for (const q of quadros) expect(q).not.toContain("data:image");
    // o servidor segue sem avatar
    expect((await api(page, "GET", "/me/profile")).avatarUrl).toBeNull();
  });

  test("foto some ao fechar a aba e não aparece em outra aba nem em outro navegador", async ({ page, browser }) => {
    const contexto = page.context();
    await page.goto("/perfil");
    await campoFoto(page).setInputFiles(await png(page));
    await esperarFoto(page);
    await page.close();

    const aba = await contexto.newPage();
    await aba.goto("/perfil");
    await expect(campoFoto(aba)).toBeVisible();
    await expect(aba.locator('img[src^="data:image/"]')).toHaveCount(0);
    expect(await chavesDeFoto(aba)).toEqual([]);

    const outro = await browser.newContext({ baseURL: ORIGEM });
    await outro.addCookies(await contexto.cookies());
    const p2 = await outro.newPage();
    await p2.goto("/perfil");
    await expect(campoFoto(p2)).toBeVisible();
    await expect(p2.locator('img[src^="data:image/"]')).toHaveCount(0);
    await outro.close();
  });

  test("arquivo acima de 5 MB, formato inválido, vazio e corrompido são rejeitados com mensagem", async ({ page }) => {
    await page.goto("/perfil");
    const boa = await png(page);
    await campoFoto(page).setInputFiles(boa);
    await esperarFoto(page);
    const antes = await fotoNoCabecalho(page).getAttribute("src");
    const grande = Buffer.alloc(5 * 1024 * 1024 + 1);
    boa.buffer.copy(grande); // PNG válido no começo: só o tamanho reprova

    const casos = [
      { name: "grande.png", mimeType: "image/png", buffer: grande, msg: "até 5 MB" },
      { name: "a.gif", mimeType: "image/gif", buffer: Buffer.from("GIF89a"), msg: "JPG, PNG ou WEBP" },
      { name: "a.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"), msg: "JPG, PNG ou WEBP" },
      { name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("oi"), msg: "JPG, PNG ou WEBP" },
      { name: "vazio.png", mimeType: "image/png", buffer: Buffer.alloc(0), msg: "vazio" },
      { name: "corrompido.png", mimeType: "image/png", buffer: Buffer.from("isto não é um png"), msg: "Não foi possível ler a imagem" },
    ];
    for (const { msg, ...arquivo } of casos) {
      await campoFoto(page).setInputFiles(arquivo);
      // a dica do campo também cita formatos e limite: o alvo é só o alerta
      await expect(page.getByRole("alert").filter({ hasText: msg }), arquivo.name).toBeVisible();
      await expect(campoFoto(page)).toHaveAttribute("aria-invalid", "true");
      expect(await fotoNoCabecalho(page).getAttribute("src"), `${arquivo.name} não pode trocar a foto`).toBe(antes);
    }
    // um arquivo bom depois limpa o erro
    await campoFoto(page).setInputFiles(boa);
    await expect(page.getByText("Foto atualizada.")).toBeVisible();
    await expect(campoFoto(page)).not.toHaveAttribute("aria-invalid", "true");

    await page.getByRole("button", { name: "Remover foto" }).click();
    await expect(page.locator('img[src^="data:image/"]')).toHaveCount(0);
    expect(await chavesDeFoto(page)).toEqual([]);
  });

  test("com a CSP do nginx no build de produção a foto aparece e nada é bloqueado", async ({ page }) => {
    const web = join(__dirname, "../../apps/web");
    const dist = join(web, "dist");
    expect(existsSync(join(dist, "index.html")), "rode `npm run build` antes").toBe(true);
    const index = readFileSync(join(dist, "index.html"), "utf8");
    const script = index.match(/<script>([\s\S]*?)<\/script>/)![1].replace(/\r\n?/g, "\n");
    const csp = readFileSync(join(web, "snippets/seguranca.conf"), "utf8")
      .match(/add_header Content-Security-Policy "([^"]+)"/)![1]
      .replace("__TEMA_HASH__", createHash("sha256").update(script).digest("base64"));

    // mesma origem do ambiente (a API confere o Origin), mas os arquivos saem do dist com o cabeçalho do nginx
    await page.route((u) => u.origin === new URL(ORIGEM).origin && !u.pathname.startsWith("/api/"), (r) => {
      const arquivo = join(dist, new URL(r.request().url()).pathname);
      const path = existsSync(arquivo) && statSync(arquivo).isFile() ? arquivo : join(dist, "index.html");
      return r.fulfill({ path, headers: path.endsWith(".html") ? { "content-type": "text/html; charset=utf-8", "content-security-policy": csp } : undefined });
    });
    await page.addInitScript(() => {
      const w = window as unknown as { bloqueios: string[] };
      w.bloqueios = [];
      document.addEventListener("securitypolicyviolation", (e) => w.bloqueios.push(`${e.violatedDirective} ${e.blockedURI}`));
    });

    const resposta = await page.goto("/perfil");
    expect(resposta!.headers()["content-security-policy"]).toBe(csp);
    await campoFoto(page).setInputFiles(await png(page));
    await expect(page.getByText("Foto atualizada.")).toBeVisible();
    await fotoEmTodasAsTelas(page);
    await page.getByRole("banner").getByRole("button", { name: /^Promoções/ }).click();
    await expect(page.getByRole("dialog", { name: "Promoções" }).getByRole("listitem").first()).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { bloqueios: string[] }).bloqueios)).toEqual([]);
  });

  test("sair apaga a foto da sessão", async ({ page }) => {
    await page.context().clearCookies();
    await logar(page, s.email); // sessão própria: sair invalida o cookie
    await page.goto("/perfil");
    await campoFoto(page).setInputFiles(await png(page));
    await esperarFoto(page);
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/$/);
    expect(await chavesDeFoto(page)).toEqual([]);
  });
});
