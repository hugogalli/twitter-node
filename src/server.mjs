import Fastify from 'fastify';

const app = Fastify({ logger: true });

app.get('/health', async () => ({ status: 'ok' }));

const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';

try {
  await app.listen({ port: PORT, host: HOST });
  app.log.info(`API running on http://${HOST}:${PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
