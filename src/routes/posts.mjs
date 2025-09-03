// src/routes/posts.mjs
import { prisma } from '../lib/prisma.mjs';
import { CreatePostBody, PostsListQuery } from '../schemas/posts.mjs';
import { z } from 'zod';

// schema local para rotas que usam :postId
const PostIdParam = z.object({
  postId: z.coerce.number().int().positive()
});

export default async function postsRoutes(app) {
  // criar post
  app.post(
    '/posts',
    {
      preHandler: app.auth,
      schema: {
        body: CreatePostBody
      }
    },
    async (request, reply) => {
      const { content } = request.body;
      const authorId = request.user.sub;

      const post = await prisma.post.create({
        data: { content: content.trim(), authorId },
        select: {
          id: true,
          content: true,
          createdAt: true,
          author: { select: { id: true, name: true, email: true } }
        }
      });

      return reply.code(201).send(post);
    }
  );

  // listar posts paginados
  app.get(
    '/posts',
    {
      preHandler: app.auth,
      schema: { querystring: PostsListQuery }
    },
    async (request) => {
      const { page, limit } = request.query;
      const skip = (page - 1) * limit;
      const me = request.user.sub;

      const [itemsRaw, total] = await Promise.all([
        prisma.post.findMany({
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            content: true,
            createdAt: true,
            author: { select: { id: true, name: true } },
            _count: { select: { likes: true, comments: true, reposts: true } },
            likes: { where: { userId: me }, select: { id: true } },
            reposts: { where: { userId: me }, select: { id: true } }
          }
        }),
        prisma.post.count()
      ]);

      const items = itemsRaw.map((p) => ({
        id: p.id,
        content: p.content,
        createdAt: p.createdAt,
        author: p.author,
        counts: {
          likes: p._count.likes,
          comments: p._count.comments,
          reposts: p._count.reposts
        },
        likedByMe: p.likes.length > 0,
        repostedByMe: p.reposts.length > 0
      }));

      return {
        items,
        meta: { page, limit, total, pages: Math.ceil(total / limit) }
      };
    }
  );

  // curtir um post (idempotente via upsert)
  app.post(
    '/posts/:postId/like',
    {
      preHandler: app.auth,
      schema: { params: PostIdParam }
    },
    async (request, reply) => {
      const { postId } = request.params;

      // garante que o post existe
      const exists = await prisma.post.findUnique({
        where: { id: postId },
        select: { id: true }
      });
      if (!exists) return reply.code(404).send({ error: 'post não encontrado' });

      const userId = request.user.sub;

      // upsert em chave composta evita erro de duplicidade e torna idempotente
      await prisma.like.upsert({
        where: { postId_userId: { postId, userId } },
        create: { postId, userId },
        update: {}
      });

      return reply.send({ liked: true });
    }
  );

  // descurtir um post (idempotente)
  app.delete(
    '/posts/:postId/like',
    {
      preHandler: app.auth,
      schema: { params: PostIdParam }
    },
    async (request) => {
      const { postId } = request.params;
      const userId = request.user.sub;

      await prisma.like.deleteMany({ where: { postId, userId } });
      return { liked: false };
    }
  );

  // repost de um post
  app.post(
    '/posts/:postId/repost',
    {
      preHandler: app.auth,
      schema: { params: PostIdParam }
    },
    async (request, reply) => {
      const { postId } = request.params;

      const exists = await prisma.post.findUnique({
        where: { id: postId },
        select: { id: true }
      });
      if (!exists) return reply.code(404).send({ error: 'post não encontrado' });

      const userId = request.user.sub;
      try {
        await prisma.repost.create({ data: { postId, userId } });
      } catch (e) {
        // P2002 = unique violation postId+userId, torna idempotente
        if (e.code !== 'P2002') throw e;
      }
      return reply.send({ reposted: true });
    }
  );

  // remover repost
  app.delete(
    '/posts/:postId/repost',
    {
      preHandler: app.auth,
      schema: { params: PostIdParam }
    },
    async (request) => {
      const { postId } = request.params;
      const userId = request.user.sub;

      await prisma.repost.deleteMany({ where: { postId, userId } });
      return { reposted: false };
    }
  );

  // detalhe do post com comentários paginados
  app.get(
    '/posts/:postId',
    {
      preHandler: app.auth,
      schema: {
        params: PostIdParam,
        querystring: PostsListQuery // usamos page/limit para paginar comentários
      }
    },
    async (request, reply) => {
      const { postId } = request.params;
      const { page, limit } = request.query;

      const me = request.user.sub;
      const skip = (page - 1) * limit;

      const post = await prisma.post.findUnique({
        where: { id: postId },
        select: {
          id: true,
          content: true,
          createdAt: true,
          author: { select: { id: true, name: true } },
          _count: { select: { likes: true, comments: true, reposts: true } },
          likes: { where: { userId: me }, select: { id: true } },
          reposts: { where: { userId: me }, select: { id: true } },
          comments: {
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              content: true,
              createdAt: true,
              author: { select: { id: true, name: true } }
            }
          }
        }
      });

      if (!post) return reply.code(404).send({ error: 'post não encontrado' });

      return {
        id: post.id,
        content: post.content,
        createdAt: post.createdAt,
        author: post.author,
        counts: {
          likes: post._count.likes,
          comments: post._count.comments,
          reposts: post._count.reposts
        },
        likedByMe: post.likes.length > 0,
        repostedByMe: post.reposts.length > 0,
        comments: {
          items: post.comments,
          meta: {
            page,
            limit,
            total: post._count.comments,
            pages: Math.ceil(post._count.comments / limit)
          }
        }
      };
    }
  );
}
