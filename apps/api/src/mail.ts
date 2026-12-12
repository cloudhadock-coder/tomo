import nodemailer from "nodemailer";
import { OTP_TTL_MIN } from "@tomo/shared";
import { env } from "./env.js";

export type EnviarCodigo = (email: string, code: string) => Promise<void>;

const transporte = env.SMTP_URL ? nodemailer.createTransport(env.SMTP_URL) : null;

export const enviarCodigo: EnviarCodigo = async (email, code) => {
  if (!transporte) {
    // shortcut: sem SMTP_URL (só em dev) o código vai para o console; produção exige SMTP_URL (env.ts)
    console.log(`[tomo] código de login para ${email}: ${code}`);
    return;
  }
  await transporte.sendMail({
    from: env.MAIL_FROM,
    to: email,
    subject: `Seu código Tomo: ${code}`,
    text: `Seu código de acesso ao Tomo é ${code}. Ele vale por ${OTP_TTL_MIN} minutos. Se não foi você, ignore este e-mail.`,
  });
};
