import { randomBytes } from "node:crypto";
import { z } from "zod";

const vazioVira = <T extends z.ZodTypeAny>(s: T) => z.preprocess((v) => (v === "" ? undefined : v), s);

const Schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(3000),
  ALLOWED_ORIGIN: z.string().default("http://localhost:5173").transform((s) => s.split(",").map((o) => o.trim()).filter(Boolean)),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0), // proxies confiáveis à frente da API (nginx do compose = 1); 0 = sem proxy
  AUTH_RATE_MAX: z.coerce.number().int().default(10), // requisições/min por IP em request-code e verify
  OTP_PEPPER: vazioVira(z.string().min(16).optional()),
  SMTP_URL: vazioVira(z.string().optional()),
  MAIL_FROM: z.string().default("Tomo <nao-responda@tomo.local>"),
  GOOGLE_BOOKS_API_KEY: vazioVira(z.string().optional()),
  AMAZON_AFFILIATE_TAG: vazioVira(z.string().optional()),
  MERCADOLIVRE_AFFILIATE_ID: vazioVira(z.string().optional()),
  SHOPEE_AFFILIATE_ID: vazioVira(z.string().optional()),
});

export function lerEnv(raw: NodeJS.ProcessEnv = process.env) {
  const e = Schema.parse(raw);
  const prod = e.NODE_ENV === "production";
  if (prod && !e.OTP_PEPPER) throw new Error("OTP_PEPPER é obrigatório em produção (mín. 16 caracteres)");
  if (prod && raw.DATABASE_URL?.includes("troque-esta-senha")) throw new Error("DATABASE_URL usa a senha de exemplo; defina uma senha própria");
  if (prod && !e.SMTP_URL) throw new Error("SMTP_URL é obrigatório em produção");
  // shortcut: sem OTP_PEPPER em dev usa um aleatório por processo (códigos pendentes morrem ao reiniciar), definir no .env para persistir
  return { ...e, prod, OTP_PEPPER: e.OTP_PEPPER ?? randomBytes(24).toString("hex") };
}
export const env = lerEnv();
