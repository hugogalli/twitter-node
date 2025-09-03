// src/server.mjs
import { buildApp } from './app.mjs';

const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';

const app = await buildApp();

try {
  await app.listen({ port: PORT, host: HOST });
  app.log.info(`API running on http://${HOST}:${PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
