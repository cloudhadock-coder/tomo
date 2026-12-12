// Lê o código OTP do e-mail capturado pelo Mailpit (API HTTP em MAILPIT_URL, padrão :8025).
// Alternativa sem Mailpit: defina E2E_OTP com um código fixo aceito pelo ambiente de teste.
// shortcut: depende do Mailpit; se o Back documentar outro canal (ex.: log do console da API) em .env.example, trocar só esta função.
const MAILPIT = process.env.MAILPIT_URL ?? "http://localhost:8025";

export async function lerOtp(email: string, depoisDe = Date.now() - 5_000): Promise<string> {
  if (process.env.E2E_OTP) return process.env.E2E_OTP;
  for (let i = 0; i < 20; i++) {
    const lista = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json() as { messages?: { ID: string; Created: string }[] };
    const msg = (lista.messages ?? []).filter((m) => Date.parse(m.Created) >= depoisDe).sort((a, b) => Date.parse(b.Created) - Date.parse(a.Created))[0];
    if (msg) {
      const corpo = await (await fetch(`${MAILPIT}/api/v1/message/${msg.ID}`)).json() as { Text?: string };
      const m = corpo.Text?.match(/\b(\d{6})\b/);
      if (m) return m[1];
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Nenhum e-mail com OTP para ${email} em ${MAILPIT}`);
}
