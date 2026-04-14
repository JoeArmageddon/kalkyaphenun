import { callOpenRouterJson, generateImageWithOpenRouter } from './openRouter';
import { uploadBufferToClothingStorage } from './storage';

const textModel = process.env.OPENROUTER_TEXT_MODEL || 'openai/gpt-4o-mini';

const asArray = (value) => (Array.isArray(value) ? value.map((item) => item.toString().toLowerCase()) : []);

const validateTags = (value) => ({
  category: value.category?.toString() || 'item',
  subcategory: value.subcategory?.toString() || value.category?.toString() || 'item',
  color: value.color?.toString() || 'neutral',
  fit: value.fit?.toString() || 'regular',
  style: value.style?.toString() || 'clean',
  formality: value.formality?.toString() || 'casual',
  layering: value.layering?.toString() || 'base',
  weather: asArray(value.weather).length ? asArray(value.weather) : ['all'],
  aesthetic: value.aesthetic?.toString() || 'minimal',
  occasionTags: asArray(value.occasion_tags),
  season: asArray(value.season)
});

const validateOutfits = (value) => {
  const outfits = Array.isArray(value) ? value : value.outfits;

  if (!Array.isArray(outfits)) {
    throw new Error('Outfit response must be an array.');
  }

  return outfits.map((outfit) => ({
    outfit: Array.isArray(outfit.outfit) ? outfit.outfit.map(String) : [],
    description: outfit.description?.toString() || 'A balanced outfit from your wardrobe.'
  }));
};

export const analyzeClothing = async (imageUrl) =>
  callOpenRouterJson({
    model: textModel,
    validate: validateTags,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text:
              'You are a fashion expert. Analyze this clothing item and return JSON only: { "category": "", "subcategory": "", "color": "", "fit": "", "style": "", "formality": "", "layering": "", "weather": [], "aesthetic": "", "occasion_tags": [], "season": [] }. Use categories like tops, bottoms, outerwear, footwear, accessories. Use specific subcategories like oversized t-shirt, kurta, chinos, loafers.'
          },
          {
            type: 'image_url',
            image_url: { url: imageUrl }
          }
        ]
      }
    ]
  });

export const generateImageUrlFromPrompt = async (prompt, { folder = 'generated', label = 'image', messages } = {}) => {
  const image = await generateImageWithOpenRouter({
    prompt,
    messages,
    label
  });

  return uploadBufferToClothingStorage({
    buffer: image.buffer,
    contentType: image.contentType,
    folder
  });
};

export const generateOutfitPlan = async ({ items, occasion, occasionConfig, timeOfDay, style, retryFeedback }) =>
  callOpenRouterJson({
    model: textModel,
    validate: validateOutfits,
    messages: [
      {
        role: 'user',
        content: `You are a professional stylist.\n\nWardrobe:\n${JSON.stringify(items)}\n\nOccasion:\n${JSON.stringify(occasionConfig)}\n\nContext:\n- Occasion name: ${occasion}\n- Time: ${timeOfDay}\n- Style direction: ${style}\n${retryFeedback ? `- Retry feedback: ${retryFeedback}\n` : ''}\nRules:\n- follow occasion strictly\n- ensure color harmony\n- balance fit\n- ensure realism\n- avoid repeating exact previous combinations\n- include footwear in every outfit\n- return 3 noticeably different looks, not minor variations\n- vary the hero pieces across the 3 looks whenever the wardrobe allows\n- do not reuse the same top in multiple looks unless there are no strong alternatives\n- do not reuse the same bottom in multiple looks unless there are no strong alternatives\n- avoid reusing the same footwear across all 3 looks unless the wardrobe is very limited\n- make each description explain what makes that look distinct\n- Return exactly 3 outfits\n\nReturn JSON:\n[{ "outfit": ["item_id"], "description": "" }]`
      }
    ]
  });

export const addMayankPersona = async (outfits) =>
  callOpenRouterJson({
    model: textModel,
    validate: validateOutfits,
    messages: [
      {
        role: 'user',
        content: `Rewrite this outfit in the style of Mayank Yadav:\n- clean\n- athletic\n- minimal\n\nAdd tag: 'Mayank Approved'.\n\nReturn the same JSON array schema with descriptions updated:\n${JSON.stringify(outfits)}`
      }
    ]
  });
