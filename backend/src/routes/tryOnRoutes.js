import { Router } from 'express';

import { tryOn } from '../controllers/tryOnController.js';
import { imageUpload } from '../middleware/upload.js';

export const tryOnRoutes = Router();

tryOnRoutes.post('/try-on', imageUpload.single('image'), tryOn);
tryOnRoutes.post('/', imageUpload.single('image'), tryOn);
