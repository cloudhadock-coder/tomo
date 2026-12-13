// Foto do perfil: fica só no sessionStorage deste navegador. Nada daqui vai ao servidor.
export const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"];
export const LIMITE_FOTO = 5 * 1024 * 1024;
const LADO = 256;
const PREFIXO = "tomo.foto.";

/** Mensagem de erro, ou null se o arquivo pode ser usado. */
export function validarFoto({ type, size }: { type: string; size: number }): string | null {
  if (!TIPOS_FOTO.includes(type)) return "Use uma imagem JPG, PNG ou WEBP.";
  if (size === 0) return "O arquivo está vazio.";
  if (size > LIMITE_FOTO) return "A imagem pode ter até 5 MB.";
  return null;
}

/** Quadrado central da original e o lado final (nunca amplia). */
export function recorte(largura: number, altura: number) {
  const lado = Math.min(largura, altura);
  return { x: (largura - lado) / 2, y: (altura - lado) / 2, lado, destino: Math.min(LADO, lado) };
}

/** Reduz e comprime para data: URL. Sem blob:, que a CSP não permite. */
export async function prepararFoto(arquivo: File): Promise<string> {
  const invalido = validarFoto(arquivo);
  if (invalido) throw new Error(invalido);
  const ilegivel = () => new Error("Não foi possível ler a imagem. Tente outro arquivo.");
  const img = await createImageBitmap(arquivo).catch(() => { throw ilegivel(); });
  const { x, y, lado, destino } = recorte(img.width, img.height);
  const tela = Object.assign(document.createElement("canvas"), { width: destino, height: destino });
  const ctx = tela.getContext("2d");
  if (!ctx) throw ilegivel();
  ctx.fillStyle = "white"; // JPEG não tem transparência
  ctx.fillRect(0, 0, destino, destino);
  ctx.drawImage(img, x, y, lado, lado, 0, 0, destino, destino);
  img.close();
  return tela.toDataURL("image/jpeg", 0.85);
}

export function lerFoto(userId: string): string | null {
  try {
    const v = sessionStorage.getItem(PREFIXO + userId);
    return v?.startsWith("data:image/") ? v : null;
  } catch { return null; }
}

export function gravarFoto(userId: string, dataUrl: string) {
  try { sessionStorage.setItem(PREFIXO + userId, dataUrl); }
  catch { throw new Error("O navegador não tem espaço (ou bloqueou o armazenamento) para guardar a foto."); }
}

export function removerFoto(userId: string) {
  try { sessionStorage.removeItem(PREFIXO + userId); } catch { /* armazenamento bloqueado: não há foto gravada */ }
}

/** Ao sair, excluir a conta ou expirar a sessão (quando o id já pode não ser conhecido). */
export function apagarFotos() {
  try { Object.keys(sessionStorage).filter((k) => k.startsWith(PREFIXO)).forEach((k) => sessionStorage.removeItem(k)); } catch { /* idem */ }
}
