// src/routes/auth.mjs
import { prisma } from '../lib/prisma.mjs';
import bcrypt from 'bcryptjs';
import { RegisterBody, UserPublic, LoginBody, TokensResponse } from '../schemas/auth.mjs';

export default async function authRoutes(app) {
  app.post(
    '/auth/register',
    {
      schema: {
        body: RegisterBody,
        response: { 201: UserPublic }
      }
    },
    async (request, reply) => {
      const { email, password, name } = request.body;

      const exists = await prisma.user.findUnique({ where: { email } });
      if (exists) return reply.code(409).send({ error: 'email já registrado' });

      const hash = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({
        data: { email, password: hash, name },
        select: { id: true, email: true, name: true, createdAt: true }
      });

      return reply.code(201).send({ ...user, createdAt: user.createdAt.toISOString() });
    }
  );

  app.post(
    '/auth/login',
    {
      schema: {
        body: LoginBody,
        response: { 200: TokensResponse }
      }
    },
    async (request, reply) => {
      const { email, password } = request.body;

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) return reply.code(401).send({ error: 'credenciais inválidas' });

      const ok = await bcrypt.compare(password, user.password);
      if (!ok) return reply.code(401).send({ error: 'credenciais inválidas' });

      const payload = { sub: user.id, email: user.email, name: user.name };
      const accessToken = app.jwt.sign(payload);
      const refreshToken = app.jwt.sign(
        { sub: user.id },
        { expiresIn: '7d', secret: process.env.JWT_REFRESH_SECRET }
      );

      return reply.send({ accessToken, refreshToken });
    }
  );

  app.post('/auth/refresh', async (request, reply) => {
    const { refreshToken } = request.body ?? {};
    if (!refreshToken) return reply.code(400).send({ error: 'refreshToken é obrigatório' });

    try {
      const decoded = app.jwt.verify(refreshToken, { secret: process.env.JWT_REFRESH_SECRET });
      const user = await prisma.user.findUnique({ where: { id: decoded.sub } });
      if (!user) return reply.code(401).send({ error: 'refresh inválido' });

      const accessToken = app.jwt.sign({ sub: user.id, email: user.email, name: user.name });
      return reply.send({ accessToken });
    } catch {
      return reply.code(401).send({ error: 'refresh inválido' });
    }
  });

  app.get('/auth/me', { preHandler: app.auth }, async (request) => {
    return { user: request.user };
  });
}
