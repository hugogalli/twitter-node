// src/app.mjs
import Fastify from "fastify";
import jwtPlugin from "./plugins/jwt.mjs";
import authRoutes from "./routes/auth.mjs";
import postsRoutes from "./routes/posts.mjs";
import commentsRoutes from "./routes/comments.mjs";
import {
  validatorCompiler,
  serializerCompiler,
} from "fastify-type-provider-zod";

export async function buildApp() {
  const app = Fastify({ logger: true });
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  // rota de saúde para healthcheck
  app.get("/health", async () => ({ status: "ok" }));

  // plugins e rotas
  await app.register(jwtPlugin);
  await app.register(authRoutes);
  await app.register(postsRoutes);
  await app.register(commentsRoutes);

  // handler 404 padronizado
  app.setNotFoundHandler((req, reply) => {
    reply.code(404).send({ error: "not_found", path: req.url });
  });

  // handler global de erros
  app.setErrorHandler((err, req, reply) => {
    req.log.error({ err }, "unhandled_error");

    // tenta preservar status se já existir, senão 500
    const status = Number.isInteger(err.statusCode) ? err.statusCode : 500;

    // evita vazar stack em produção
    const body = {
      error: status === 500 ? "internal_error" : "request_error",
      message:
        status === 500 ? "unexpected error" : err.message ?? "invalid request",
    };

    if (!reply.sent) reply.code(status).send(body);
  });

  return app;
}
