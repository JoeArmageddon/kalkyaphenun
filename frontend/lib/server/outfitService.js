import { addMayankPersona, generateImageUrlFromPrompt, generateOutfitPlan } from './fashionAi';
import { clothingRepository } from './clothingRepository';
import { filterWardrobeItems, buildOutfitSignature, summarizeItem, validateOutfitItems } from './outfitFiltering';
import { buildBroaderOccasionConfig, normalizeOccasionConfigForGeneration } from './outfitGenerationConfig';
import { getOccasionConfig, inferWeatherProfile } from './occasionConfig';
import { selectDiversePlans } from './outfitPlanDiversity';
import { buildGeneratedOutfitCandidate, buildSelectedOutfitPayload, findExistingSavedOutfit } from './outfitSelection';
import { outfitRepository } from './outfitRepository';
import { getCachedWardrobe } from './wardrobeCache';

const byCategory = (items, category) => items.filter((item) => item.category === category);

const usageCountsFromHistory = (history = []) => {
  const counts = new Map();

  history.forEach((outfit) => {
    (outfit.items || []).forEach((item) => {
      const id = item.id || item._id;
      counts.set(id, (counts.get(id) || 0) + 1);
    });
  });

  return counts;
};

const generateDescription = (items, occasionConfig) => {
  const line = items.map((item) => item.subcategory || item.category).join(', ');
  return `Mayank Approved: ${occasionConfig.vibe}. Built around ${line} with ${occasionConfig.color_preference.toLowerCase()}.`;
};

const historySignatures = (history = []) =>
  new Set(
    history
      .map((outfit) => buildOutfitSignature(outfit.items || []))
      .filter(Boolean)
  );

const validatePlan = (plans, itemIndex, occasionConfig, priorSignatures) => {
  const reasons = [];
  const valid = [];

  plans.forEach((plan, index) => {
    const items = plan.outfit.map((id) => itemIndex.get(id)).filter(Boolean);

    if (items.length === 0) {
      reasons.push(`Outfit ${index + 1} used unknown wardrobe items.`);
      return;
    }

    const signature = buildOutfitSignature(items);
    const validation = validateOutfitItems(items, occasionConfig);

    if (priorSignatures.has(signature)) {
      reasons.push(`Outfit ${index + 1} repeated a past combination.`);
      return;
    }

    if (!validation.valid) {
      reasons.push(`Outfit ${index + 1}: ${validation.reasons.join(' ')}`);
      return;
    }

    valid.push({
      ...plan,
      outfit: items.map((item) => item.id)
    });
  });

  return {
    valid,
    reasons
  };
};

const buildFallbackPlans = (items, occasionConfig, priorSignatures, usageCounts, weatherProfile) => {
  const tops = byCategory(items, 'tops');
  const bottoms = byCategory(items, 'bottoms');
  const footwear = byCategory(items, 'footwear');
  const outerwear = byCategory(items, 'outerwear');
  const accessories = byCategory(items, 'accessories');
  const prefersLayer = weatherProfile.some((value) => ['cool', 'cold', 'rain'].includes(value));
  const candidates = [];

  tops.slice(0, 6).forEach((top) => {
    bottoms.slice(0, 6).forEach((bottom) => {
      footwear.slice(0, 4).forEach((shoe) => {
        const layers = prefersLayer ? [outerwear[0], outerwear[1], null] : [null, outerwear[0]];

        layers.forEach((layer) => {
          const accessory = accessories.find((item) => (usageCounts.get(item.id) || 0) === 0) || accessories[0] || null;
          const outfitItems = [top, bottom, shoe, layer, accessory].filter(Boolean);
          const signature = buildOutfitSignature(outfitItems);
          const validation = validateOutfitItems(outfitItems, occasionConfig);

          if (!signature || priorSignatures.has(signature) || !validation.valid) {
            return;
          }

          const score = outfitItems.reduce((sum, item) => sum + (usageCounts.get(item.id) || 0), 0);
          candidates.push({
            outfit: outfitItems.map((item) => item.id),
            description: generateDescription(outfitItems, occasionConfig),
            score
          });
        });
      });
    });
  });

  const ranked = candidates.sort((left, right) => left.score - right.score);
  return selectDiversePlans(ranked, new Map(items.map((item) => [item.id, item])), 3);
};

const applyPersonaDescriptions = async (plans) => {
  try {
    const rewritten = await addMayankPersona(plans);
    return plans.map((plan, index) => ({
      ...plan,
      description: rewritten[index]?.description || (plan.description.includes('Mayank Approved') ? plan.description : `Mayank Approved: ${plan.description}`)
    }));
  } catch (error) {
    console.error(error);
    return plans.map((plan) => ({
      ...plan,
      description: plan.description.includes('Mayank Approved') ? plan.description : `Mayank Approved: ${plan.description}`
    }));
  }
};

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
  const wardrobe = await getCachedWardrobe(userId, () => clothingRepository.listByUser(userId, 200));
  const occasionConfig = normalizeOccasionConfigForGeneration(getOccasionConfig(occasion));
  const history = await outfitRepository.listByUser(userId, 50);
  const weatherProfile = inferWeatherProfile({ occasion, season });
  const broaderOccasionConfig = buildBroaderOccasionConfig(occasionConfig);
  const relevantItems = filterWardrobeItems(wardrobe, {
    occasion,
    season,
    style,
    occasionConfig,
    history,
    weatherProfile
  }).slice(0, 30);
  const broaderRelevantItems = filterWardrobeItems(wardrobe, {
    occasion,
    season,
    style,
    occasionConfig: broaderOccasionConfig,
    history,
    weatherProfile,
    requireOccasionMatch: false
  }).slice(0, 40);

  if (relevantItems.length === 0 && broaderRelevantItems.length === 0) {
    const error = new Error('Upload clothing before generating outfits.');
    error.statusCode = 400;
    throw error;
  }

  const priorSignatures = historySignatures(history);
  const usageCounts = usageCountsFromHistory(history);
  const generateFromPool = async (items, activeOccasionConfig) => {
    if (items.length === 0) {
      return [];
    }

    const itemIndex = new Map(items.map((item) => [item.id, item]));
    let planned = [];
    let validation = { valid: [], reasons: [] };

    try {
      planned = await generateOutfitPlan({
        items: items.map((item) => ({
          id: item.id,
          category: item.category,
          subcategory: item.subcategory,
          color: item.color,
          fit: item.fit,
          style: item.style,
          formality: item.formality,
          layering: item.layering,
          weather: item.weather,
          aesthetic: item.aesthetic,
          occasion_tags: item.occasionTags,
          season: item.season
        })),
        occasion,
        occasionConfig: activeOccasionConfig,
        timeOfDay,
        style
      });
      validation = validatePlan(planned, itemIndex, activeOccasionConfig, priorSignatures);

      if (validation.valid.length < 3) {
        planned = await generateOutfitPlan({
          items: items.map((item) => ({
            id: item.id,
            category: item.category,
            subcategory: item.subcategory,
            color: item.color,
            fit: item.fit,
            style: item.style,
            formality: item.formality,
            layering: item.layering,
            weather: item.weather,
            aesthetic: item.aesthetic,
            occasion_tags: item.occasionTags,
            season: item.season
          })),
          occasion,
          occasionConfig: activeOccasionConfig,
          timeOfDay,
          style,
          retryFeedback: validation.reasons.join(' ')
        });
        validation = validatePlan(planned, itemIndex, activeOccasionConfig, priorSignatures);
      }
    } catch (error) {
      console.error(error);
    }

    const finalPlans =
      validation.valid.length >= 3
        ? selectDiversePlans(validation.valid, itemIndex, 3)
        : buildFallbackPlans(items, activeOccasionConfig, priorSignatures, usageCounts, weatherProfile);

    if (finalPlans.length === 0) {
      return [];
    }

    const personaPlans = await applyPersonaDescriptions(finalPlans);

    return Promise.all(
      personaPlans.slice(0, 3).map(async (plannedOutfit) => {
        const itemsForOutfit = plannedOutfit.outfit.map((id) => itemIndex.get(id)).filter(Boolean);
        const visual = await generateOutfitImage(itemsForOutfit, userId);

        return buildGeneratedOutfitCandidate({
          items: itemsForOutfit,
          description: plannedOutfit.description,
          imageUrl: visual.imageUrl
        });
      })
    );
  };

  const primaryOutfits = await generateFromPool(relevantItems, occasionConfig);
  const outfits = primaryOutfits.length > 0 ? primaryOutfits : await generateFromPool(broaderRelevantItems, broaderOccasionConfig);

  return {
    outfits,
    relevantItemCount: (primaryOutfits.length > 0 ? relevantItems : broaderRelevantItems).length,
    occasionConfig: primaryOutfits.length > 0 ? occasionConfig : broaderOccasionConfig
  };
};

export const saveSelectedOutfitFlow = async ({ userId, outfit }) => {
  const selectedOutfit = buildSelectedOutfitPayload(outfit);

  if (!selectedOutfit.items.length) {
    const error = new Error('Select an outfit before saving.');
    error.statusCode = 400;
    throw error;
  }

  const history = await outfitRepository.listByUser(userId, 50);
  const existing = findExistingSavedOutfit(history, selectedOutfit);

  if (existing) {
    return existing;
  }

  return outfitRepository.create({
    userId,
    items: selectedOutfit.items,
    description: selectedOutfit.description,
    imageUrl: selectedOutfit.imageUrl
  });
};
