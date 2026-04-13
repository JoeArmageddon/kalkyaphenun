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
              'You are a fashion expert. Analyze this clothing item and return JSON only: { "category": "", "subcategory": "", "color": "", "fit": "", "style": "", "occasion_tags": [], "season": [] }. Use categories like tops, bottoms, outerwear, footwear, accessories. Use specific subcategories like oversized t-shirt, kurta, chinos, loafers.'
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

export const generateOutfitPlan = async ({ items, occasion, timeOfDay, style }) =>
  callOpenRouterJson({
    model: textModel,
    validate: validateOutfits,
    messages: [
      {
        role: 'user',
        content: `You are a personal stylist for a modern Indian male wardrobe.\n\nWardrobe:\n${JSON.stringify(items)}\n\nContext:\n- Occasion: ${occasion}\n- Time: ${timeOfDay}\n- Style: ${style}\n\nRules:\n- Return 2 to 3 outfits only\n- Only use given wardrobe items\n- Ensure color harmony with neutral anchors and one statement piece at most\n- Balance fit proportions, for example oversized top with cleaner bottoms\n- Keep combinations realistic for Indian weather and social context\n- Use traditional pieces for Haldi, Mehendi, Reception, and other wedding contexts when available\n\nReturn JSON:\n[{ "outfit": ["item_id"], "description": "" }]`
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
