import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { outfitRoutes } from './routes/outfitRoutes.js';
import { tryOnRoutes } from './routes/tryOnRoutes.js';
import { voiceRoutes } from './routes/voiceRoutes.js';
import { wardrobeRoutes } from './routes/wardrobeRoutes.js';

export const createApp = () => {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      limit: 120,
      standardHeaders: true,
      legacyHeaders: false
    })
  );

  app.get('/health', (_request, response) => {
    response.json({ ok: true, service: 'kal-kya-pehnun-api' });
  });

  app.use('/api/wardrobe', wardrobeRoutes);
  app.use('/api/outfits', outfitRoutes);
  app.use('/api/voice', voiceRoutes);
  app.use('/api', tryOnRoutes);

  app.use('/generate-outfit', outfitRoutes);
  app.use('/try-on', tryOnRoutes);

  app.use(errorHandler);

  return app;
};
