import { createApp } from './app.js';
import { env } from './config/env.js';

const startServer = async () => {
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Kal Kya Pehnun API running on http://localhost:${env.port}`);
  });
};

startServer().catch((error) => {
  console.error('Failed to start API', error);
  process.exit(1);
});
