import { buildApp } from "./app.js";
import { env } from "./env.js";
import { limpar } from "./limpeza.js";

const app = await buildApp();
// limpeza de dados vencidos (LGPD/crescimento): ao subir e de hora em hora
const limparAgora = () => limpar().catch((e) => app.log.error(e, "falha na limpeza"));
await limparAgora();
setInterval(limparAgora, 3600_000).unref();
await app.listen({ port: env.PORT, host: "0.0.0.0" });
