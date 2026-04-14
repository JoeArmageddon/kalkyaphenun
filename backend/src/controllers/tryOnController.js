import { z } from 'zod';

import { generateTryOn } from '../services/tryOnService.js';

const tryOnSchema = z.object({
  outfitDescription: z.string().min(3)
});

export const tryOn = async (request, response, next) => {
  try {
    if (!request.file) {
      const error = new Error('User image is required');
      error.statusCode = 400;
      throw error;
    }

    const input = tryOnSchema.parse(request.body);
    const result = await generateTryOn({
      file: request.file,
      outfitDescription: input.outfitDescription
    });

    response.json(result);
  } catch (error) {
    next(error);
  }
};
