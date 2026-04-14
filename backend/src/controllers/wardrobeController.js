import { z } from 'zod';

import {
  getWardrobeItem,
  listWardrobe,
  updateWardrobeItem,
  uploadAndTagClothing
} from '../services/wardrobeService.js';

const updateSchema = z.object({
  category: z.string().min(1).optional(),
  color: z.string().min(1).optional(),
  fit: z.string().min(1).optional(),
  style: z.string().min(1).optional(),
  occasionTags: z.array(z.string()).optional(),
  season: z.array(z.string()).optional()
});

export const uploadClothing = async (request, response, next) => {
  try {
    if (!request.file) {
      const error = new Error('Image is required');
      error.statusCode = 400;
      throw error;
    }

    const item = await uploadAndTagClothing({ file: request.file });

    response.status(201).json({ item });
  } catch (error) {
    next(error);
  }
};

export const listClothing = async (_request, response, next) => {
  try {
    const items = await listWardrobe();
    response.json({ items });
  } catch (error) {
    next(error);
  }
};

export const getClothing = async (request, response, next) => {
  try {
    const item = await getWardrobeItem({
      itemId: request.params.id
    });

    response.json({ item });
  } catch (error) {
    next(error);
  }
};

export const updateClothing = async (request, response, next) => {
  try {
    const updates = updateSchema.parse(request.body);
    const item = await updateWardrobeItem({
      itemId: request.params.id,
      updates
    });

    response.json({ item });
  } catch (error) {
    next(error);
  }
};
