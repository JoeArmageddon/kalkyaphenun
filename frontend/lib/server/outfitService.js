import { addMayankPersona, generateImageUrlFromPrompt, generateOutfitPlan } from './fashionAi';
import { clothingRepository } from './clothingRepository';
import { filterWardrobeItems, summarizeItem } from './outfitFiltering';
import { outfitRepository } from './outfitRepository';

export const generateOutfitImage = async (items, userId = 'generated') => {
  const itemLines = items.map((item) => `- ${summarizeItem(item)}`).join('\n');
  const prompt = `A full body white mannequin wearing:\n${itemLines}\n\nstudio lighting, minimal clean background, realistic lighting, premium fashion catalog style, no humans`;

  try {
    return {
      imageUrl: await generateImageUrlFromPrompt(prompt, {
        folder: `${userId}/outfits`,
        label: 'outfit'
      })
    };
  } catch (error) {
    console.error(error);
    return {
      imageUrl: null,
      fallback: 'Outfit image generation failed. The outfit was saved without a generated preview.'
    };
  }
};

export const generateOutfitFlow = async ({ userId, occasion, timeOfDay, style, season }) => {
  const wardrobe = await clothingRepository.listByUser(userId);
  const relevantItems = filterWardrobeItems(wardrobe, { occasion, season }).slice(0, 30);

  if (relevantItems.length === 0) {
    const error = new Error('Upload clothing before generating outfits.');
    error.statusCode = 400;
    throw error;
  }

  let outfitPlan;

  try {
    outfitPlan = await generateOutfitPlan({
      items: relevantItems.map((item) => ({
        id: item.id,
        category: item.category,
        subcategory: item.subcategory,
        color: item.color,
        fit: item.fit,
        style: item.style,
        occasion_tags: item.occasionTags,
        season: item.season
      })),
      occasion,
      timeOfDay,
      style
    });
    outfitPlan = await addMayankPersona(outfitPlan);
  } catch (error) {
    console.error(error);
    const fallbackLooks = [relevantItems.slice(0, 3), relevantItems.slice(3, 6).length ? relevantItems.slice(3, 6) : relevantItems.slice(0, 3)];
    outfitPlan = fallbackLooks.map((items, index) => ({
      outfit: items.map((item) => item.id),
      description:
        index === 0
          ? 'Mayank Approved: A clean, athletic, minimal look from your most relevant wardrobe pieces.'
          : 'Mayank Approved: A realistic alternate look with balanced colors and easy proportions.'
    }));
  }

  const outfits = await Promise.all(
    outfitPlan.slice(0, 3).map(async (plannedOutfit) => {
      const idSet = new Set(plannedOutfit.outfit);
      const selectedItems = relevantItems.filter((item) => idSet.has(item.id));
      const itemsForOutfit = selectedItems.length > 0 ? selectedItems : relevantItems.slice(0, 3);
      const visual = await generateOutfitImage(itemsForOutfit, userId);

      return outfitRepository.create({
        userId,
        items: itemsForOutfit,
        description: plannedOutfit.description.includes('Mayank Approved')
          ? plannedOutfit.description
          : `Mayank Approved: ${plannedOutfit.description}`,
        imageUrl: visual.imageUrl
      });
    })
  );

  return {
    outfits,
    relevantItemCount: relevantItems.length
  };
};
