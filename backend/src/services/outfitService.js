import { applyMayankPersona, filterWardrobeForContext, summarizeOutfitItem } from '../domain/outfitSelector.js';
import { clothingRepository } from '../repositories/clothingRepository.js';
import { outfitRepository } from '../repositories/outfitRepository.js';
import { enqueueAiJob } from './aiQueue.js';
import { generateImageFromPrompt, generateOutfitRecommendations } from './openRouterService.js';
import { uploadGeneratedImage } from './supabaseStorageService.js';

const currentSeason = () => {
  const month = new Date().getMonth() + 1;

  if ([12, 1, 2].includes(month)) {
    return 'winter';
  }

  if ([3, 4, 5].includes(month)) {
    return 'spring';
  }

  if ([6, 7, 8].includes(month)) {
    return 'summer';
  }

  return 'fall';
};

const findItemsForOutfit = (allItems, ids) => {
  const idSet = new Set(ids.map((id) => id.toString()));
  return allItems.filter((item) => idSet.has(item._id.toString()));
};

const generateOutfitImage = async (items) => {
  const itemLines = items.map((item) => `- ${summarizeOutfitItem(item)}`).join('\n');
  const prompt = `A full body white mannequin wearing:\n${itemLines}\n\nMinimal studio background, realistic lighting.`;
  const generatedImage = await generateImageFromPrompt(prompt);

  if (!generatedImage) {
    return null;
  }

  const uploadedImage = await uploadGeneratedImage(generatedImage, 'outfits');
  return uploadedImage.publicUrl;
};

export const generateOutfits = async ({ occasion, timeOfDay, style, note }) => {
  const wardrobe = await clothingRepository.list();
  const filtered = filterWardrobeForContext(wardrobe, {
    occasion,
    timeOfDay,
    style,
    season: currentSeason()
  });
  const usableItems = filtered.length > 0 ? filtered : wardrobe;

  if (usableItems.length === 0) {
    const error = new Error('Add wardrobe items before generating outfits');
    error.statusCode = 400;
    throw error;
  }

  const recommendations = await enqueueAiJob(() =>
    generateOutfitRecommendations({
      items: usableItems.map((item) => ({
        _id: item._id.toString(),
        category: item.category,
        color: item.color,
        fit: item.fit,
        style: item.style,
        occasionTags: item.occasionTags,
        season: item.season
      })),
      context: { occasion, timeOfDay, style, note }
    })
  );

  const personalizedOutfits = applyMayankPersona(recommendations).slice(0, 4);

  return Promise.all(
    personalizedOutfits.map(async (recommendation) => {
      const outfitItems = findItemsForOutfit(usableItems, recommendation.outfit);
      const imageUrl = await enqueueAiJob(() => generateOutfitImage(outfitItems)).catch((error) => {
        console.error('Failed to generate outfit visualization', error);
        return null;
      });

      return outfitRepository.create({
        itemIds: recommendation.outfit,
        description: recommendation.description,
        personaTag: recommendation.personaTag,
        context: { occasion, timeOfDay, style },
        imageUrl
      });
    })
  );
};

export const listOutfitHistory = () => outfitRepository.listHistory();

export const toggleFavoriteOutfit = async ({ outfitId }) => {
  const outfit = await outfitRepository.get(outfitId);

  if (!outfit) {
    const error = new Error('Outfit not found');
    error.statusCode = 404;
    throw error;
  }

  return outfitRepository.setFavorite(outfitId, !outfit.isFavorite);
};
