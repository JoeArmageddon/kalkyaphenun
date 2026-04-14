import { Router } from 'express';

import { generateOutfit, outfitHistory, toggleFavorite } from '../controllers/outfitController.js';

export const outfitRoutes = Router();

outfitRoutes.post('/generate', generateOutfit);
outfitRoutes.post('/', generateOutfit);
outfitRoutes.get('/history', outfitHistory);
outfitRoutes.patch('/:id/favorite', toggleFavorite);
