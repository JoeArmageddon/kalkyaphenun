import { clothingRepository } from '../repositories/clothingRepository.js';
import { enqueueAiJob } from './aiQueue.js';
import { analyzeClothingImage, generateImageFromPrompt } from './openRouterService.js';
import { uploadGeneratedImage, uploadImageToStorage } from './supabaseStorageService.js';

const normalizeTags = (value) => (Array.isArray(value) ? value.map((tag) => tag.toString().toLowerCase()) : []);

export const uploadAndTagClothing = async ({ file }) => {
  const uploadedImage = await uploadImageToStorage(file);
  const tags = await enqueueAiJob(() => analyzeClothingImage(uploadedImage.publicUrl));

  const item = await clothingRepository.create({
    imageUrl: uploadedImage.publicUrl,
    category: tags.category || 'item',
    color: tags.color || 'neutral',
    fit: tags.fit || 'regular',
    style: tags.style || 'clean',
    occasionTags: normalizeTags(tags.occasion_tags),
    season: normalizeTags(tags.season)
  });

  enqueueAiJob(async () => {
    const prompt = `A realistic white mannequin wearing a ${item.color} ${item.fit} ${item.category}. Studio lighting, clean background, fashion catalog style.`;
    const generatedImage = await generateImageFromPrompt(prompt);

    if (!generatedImage) {
      return;
    }

    const uploadedGeneratedImage = await uploadGeneratedImage(generatedImage, 'mannequins');
    await clothingRepository.update(item.id, {
      mannequinImageUrl: uploadedGeneratedImage.publicUrl
    });
  }).catch((error) => {
    console.error('Failed to generate mannequin image', error);
  });

  return item;
};

export const listWardrobe = () => clothingRepository.list();

export const getWardrobeItem = async ({ itemId }) => {
  const item = await clothingRepository.get(itemId);

  if (!item) {
    const error = new Error('Wardrobe item not found');
    error.statusCode = 404;
    throw error;
  }

  return item;
};

export const updateWardrobeItem = async ({ itemId, updates }) => {
  const allowedUpdates = {
    category: updates.category,
    color: updates.color,
    fit: updates.fit,
    style: updates.style,
    occasionTags: updates.occasionTags,
    season: updates.season
  };

  Object.keys(allowedUpdates).forEach((key) => {
    if (allowedUpdates[key] === undefined) {
      delete allowedUpdates[key];
    }
  });

  const item = await clothingRepository.update(itemId, allowedUpdates);

  if (!item) {
    const error = new Error('Wardrobe item not found');
    error.statusCode = 404;
    throw error;
  }

  return item;
};
