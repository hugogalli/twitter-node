// src/routes/comments.mjs
import { prisma } from '../lib/prisma.mjs';

export default async function commentsRoutes(app) {
  // criar comentário em um post
  app.post('/posts/:postId/comments', { preHandler: app.auth }, async (request, reply) => {
    const postId = Number(request.params.postId);
    const { content } = request.body ?? {};
    if (!Number.isInteger(postId) || postId <= 0) {
      return reply.code(400).send({ error: 'postId inválido' });
    }
    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return reply.code(400).send({ error: 'content é obrigatório' });
    }

    // checa se o post existe
    const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true } });
    if (!post) return reply.code(404).send({ error: 'post não encontrado' });

    const authorId = request.user.sub;
    const comment = await prisma.comment.create({
      data: { content: content.trim(), postId: postId, authorId },
      select: {
        id: true,
        content: true,
        createdAt: true,
        author: { select: { id: true, name: true } },
        post: { select: { id: true } }
      }
    });

    return reply.code(201).send(comment);
  });
}
