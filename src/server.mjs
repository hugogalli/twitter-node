import Fastify from 'fastify';
import jwtPlugin from './plugins/jwt.mjs';
import authRoutes from './routes/auth.mjs';
import postsRoutes from './routes/posts.mjs';
import commentsRoutes from './routes/comments.mjs';

const app = Fastify({ logger: true });

app.get('/health', async () => ({ status: 'ok' }));

await app.register(jwtPlugin);
await app.register(authRoutes);
await app.register(postsRoutes);
await app.register(commentsRoutes);

const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';

try {
  await app.listen({ port: PORT, host: HOST });
  app.log.info(`API running on http://${HOST}:${PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
