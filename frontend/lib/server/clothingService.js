import { analyzeClothing, generateImageUrlFromPrompt } from './fashionAi';
import { clothingRepository } from './clothingRepository';
import { uploadToClothingStorage } from './storage';

export const generateMannequin = async ({ userId = 'generated', category, subcategory, color, fit }) => {
  const garment = subcategory || category;
  const prompt = `A clean white mannequin wearing a men's ${color} ${fit} ${garment}, full body, studio lighting, minimal clean background, premium fashion catalog style, no humans`;

  try {
    return {
      mannequinUrl: await generateImageUrlFromPrompt(prompt, {
        folder: `${userId}/mannequins`,
        label: 'mannequin'
      })
    };
  } catch (error) {
    console.error(error);
    return {
      mannequinUrl: null,
      fallback: 'Mannequin generation failed. The clothing item was saved without a mannequin preview.'
    };
  }
};

export const uploadClothingFlow = async ({ userId, file }) => {
  const imageUrl = await uploadToClothingStorage({ file, folder: `${userId}/clothing` });
  let tags;

  try {
    tags = await analyzeClothing(imageUrl);
  } catch (error) {
    console.error(error);
    tags = {
      category: 'item',
      subcategory: 'item',
      color: 'neutral',
      fit: 'regular',
      style: 'clean',
      formality: 'casual',
      layering: 'base',
      weather: ['all'],
      aesthetic: 'minimal',
      occasionTags: [],
      season: []
    };
  }

  const mannequin = await generateMannequin({ userId, ...tags });
  const item = await clothingRepository.create({
    userId,
    imageUrl,
    mannequinUrl: mannequin.mannequinUrl,
    ...tags
  });

  return {
    item,
    fallback: mannequin.fallback
  };
};
