// src/plugins/jwt.mjs
import fp from 'fastify-plugin';
import fastifyJwt from '@fastify/jwt';

export default fp(async function (app) {
  if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
    app.log.error('JWT secrets não definidos no .env');
    throw new Error('Faltam JWT_SECRET e JWT_REFRESH_SECRET');
  }

  // registra JWT para access tokens
  app.register(fastifyJwt, {
    secret: process.env.JWT_SECRET,
    sign: { expiresIn: '15m' }
  });

  // decorator de guarda simples
  app.decorate('auth', async function (request, reply) {
    try {
      await request.jwtVerify();
    } catch (err) {
      return reply.code(401).send({ error: 'unauthorized' });
    }
  });
});
