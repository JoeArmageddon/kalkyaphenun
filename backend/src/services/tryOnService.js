import { enqueueAiJob } from './aiQueue.js';
import { generateImageFromPrompt } from './openRouterService.js';
import { uploadGeneratedImage, uploadImageToStorage } from './supabaseStorageService.js';

export const generateTryOn = async ({ file, outfitDescription }) => {
  const uploadedPerson = await uploadImageToStorage(file, 'try-on-inputs');
  const prompt = `Take this person's image and dress them in: ${outfitDescription}. Keep face unchanged, realistic clothing fit. Person reference image: ${uploadedPerson.publicUrl}`;
  const generatedImage = await enqueueAiJob(() => generateImageFromPrompt(prompt));

  if (!generatedImage) {
    return {
      imageUrl: uploadedPerson.publicUrl,
      message: 'Try-on image generation is unavailable until OPENROUTER_API_KEY is configured.'
    };
  }

  const uploadedTryOn = await uploadGeneratedImage(generatedImage, 'try-ons');

  return {
    imageUrl: uploadedTryOn.publicUrl
  };
};
