import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(public status: number, public erro: string, mensagem: string, public headers?: Record<string, string>) {
    super(mensagem);
  }
}
export const naoEncontrado = () => new HttpError(404, "NAO_ENCONTRADO", "Recurso não encontrado");

export function tratarErro(err: FastifyError | HttpError | ZodError, req: FastifyRequest, reply: FastifyReply) {
  if (err instanceof ZodError) return reply.code(400).send({ erro: "VALIDACAO", mensagem: "Dados inválidos", detalhes: err.issues });
  if (err instanceof HttpError) return reply.headers(err.headers ?? {}).code(err.status).send({ erro: err.erro, mensagem: err.message });
  const status = (err as FastifyError).statusCode ?? 500;
  if (status === 429) return reply.code(429).send({ erro: "LIMITE_EXCEDIDO", mensagem: "Muitas tentativas, aguarde um pouco." });
  if (status < 500) return reply.code(status).send({ erro: "REQUISICAO_INVALIDA", mensagem: status === 413 ? "Corpo grande demais" : "Requisição inválida" });
  req.log.error(err);
  return reply.code(500).send({ erro: "ERRO_INTERNO", mensagem: "Erro interno" });
}
