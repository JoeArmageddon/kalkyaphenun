import { Router } from 'express';

import {
  getClothing,
  listClothing,
  updateClothing,
  uploadClothing
} from '../controllers/wardrobeController.js';
import { imageUpload } from '../middleware/upload.js';

export const wardrobeRoutes = Router();

wardrobeRoutes.get('/', listClothing);
wardrobeRoutes.post('/', imageUpload.single('image'), uploadClothing);
wardrobeRoutes.get('/:id', getClothing);
wardrobeRoutes.patch('/:id', updateClothing);
