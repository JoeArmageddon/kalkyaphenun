import { z } from 'zod';

import { generateOutfits, listOutfitHistory, toggleFavoriteOutfit } from '../services/outfitService.js';

const generateSchema = z.object({
  occasion: z.string().min(1),
  timeOfDay: z.string().min(1),
  style: z.enum(['clean', 'flashy', 'comfy']).default('clean'),
  note: z.string().optional()
});

export const generateOutfit = async (request, response, next) => {
  try {
    const input = generateSchema.parse(request.body);
    const outfits = await generateOutfits(input);

    response.status(201).json({ outfits });
  } catch (error) {
    next(error);
  }
};

export const outfitHistory = async (_request, response, next) => {
  try {
    const outfits = await listOutfitHistory();
    response.json({ outfits });
  } catch (error) {
    next(error);
  }
};

export const toggleFavorite = async (request, response, next) => {
  try {
    const outfit = await toggleFavoriteOutfit({
      outfitId: request.params.id
    });

    response.json({ outfit });
  } catch (error) {
    next(error);
  }
};
