// src/routes/auth.mjs
import { prisma } from '../lib/prisma.mjs';
import bcrypt from 'bcryptjs';

export default async function authRoutes(app) {
  app.post('/auth/register', async (request, reply) => {
    const { email, password, name } = request.body ?? {};

    if (!email || !password || !name) {
      return reply.code(400).send({ error: 'Email, password e name são obrigatórios' });
    }

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      return reply.code(409).send({ error: 'Email já registrado' });
    }

    const hash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, password: hash, name },
      select: { id: true, email: true, name: true, createdAt: true }
    });

    return reply.code(201).send(user);
  });
}
