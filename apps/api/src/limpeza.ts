import { prisma } from "./db.js";

// Apaga o que venceu: sessões de login, códigos de acesso e cache externo (mantido 7 dias além do vencimento, pois serve de fallback).
export function limpar(agora = new Date()) {
  return prisma.$transaction([
    prisma.session.deleteMany({ where: { expiraEm: { lt: agora } } }),
    prisma.otpCode.deleteMany({ where: { expiraEm: { lt: agora } } }),
    prisma.apiCache.deleteMany({ where: { expiraEm: { lt: new Date(+agora - 7 * 86_400_000) } } }),
  ]);
}
