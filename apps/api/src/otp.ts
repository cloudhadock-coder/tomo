import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { OTP_MAX_TENTATIVAS, OTP_TAMANHO } from "@tomo/shared";

export const gerarCodigo = () => String(randomInt(0, 10 ** OTP_TAMANHO)).padStart(OTP_TAMANHO, "0");

// sha256 com pepper e e-mail: 10^6 códigos são enumeráveis, então o pepper (segredo do servidor) é o que protege um vazamento do banco.
export const hashCodigo = (email: string, code: string, pepper: string) =>
  createHash("sha256").update(`${pepper}:${email}:${code}`).digest("hex");

export type OtpEstado = { codeHash: string; expiraEm: Date; tentativas: number; usadoEm: Date | null };
export type OtpResultado = "ok" | "usado" | "expirado" | "tentativas" | "invalido";

export function avaliarOtp(otp: OtpEstado, email: string, code: string, agora: Date, pepper: string): OtpResultado {
  if (otp.usadoEm) return "usado";
  if (otp.expiraEm <= agora) return "expirado";
  if (otp.tentativas >= OTP_MAX_TENTATIVAS) return "tentativas";
  const a = Buffer.from(hashCodigo(email, code, pepper));
  const b = Buffer.from(otp.codeHash);
  return a.length === b.length && timingSafeEqual(a, b) ? "ok" : "invalido";
}
