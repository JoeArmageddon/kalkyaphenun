import { enqueueAiJob } from '../services/aiQueue.js';
import { transcribeAudio } from '../services/openRouterService.js';

export const transcribeVoice = async (request, response, next) => {
  try {
    if (!request.file) {
      const error = new Error('Audio file is required');
      error.statusCode = 400;
      throw error;
    }

    const text = await enqueueAiJob(() => transcribeAudio(request.file));
    response.json({ text });
  } catch (error) {
    next(error);
  }
};
