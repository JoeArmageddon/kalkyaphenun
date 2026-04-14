import { env } from '../config/env.js';

const requestHeaders = () => {
  if (!env.openRouter.apiKey) {
    return null;
  }

  return {
    Authorization: `Bearer ${env.openRouter.apiKey}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': 'http://localhost:3000',
    'X-Title': 'Kal Kya Pehnun'
  };
};

const parseJsonFromText = (text) => {
  const cleaned = text.replace(/```json|```/g, '').trim();
  return JSON.parse(cleaned);
};

const chatCompletion = async ({ model, messages, responseFormat }) => {
  const headers = requestHeaders();

  if (!headers) {
    throw new Error('OPENROUTER_API_KEY is not configured');
  }

  const response = await fetch(`${env.openRouter.baseUrl}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages,
      response_format: responseFormat
    })
  });

  if (!response.ok) {
    throw new Error(`OpenRouter request failed: ${response.status}`);
  }

  const payload = await response.json();
  return payload.choices?.[0]?.message?.content || '';
};

export const analyzeClothingImage = async (imageUrl) => {
  if (!env.openRouter.apiKey) {
    return {
      category: 'top',
      color: 'neutral',
      fit: 'regular',
      style: 'clean',
      occasion_tags: ['college', 'office'],
      season: ['all']
    };
  }

  const content = await chatCompletion({
    model: env.openRouter.visionModel,
    responseFormat: { type: 'json_object' },
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text:
              'You are a fashion expert. Analyze this clothing item and return JSON: { "category": string, "color": string, "fit": string, "style": string, "occasion_tags": string[], "season": string[] }'
          },
          {
            type: 'image_url',
            image_url: { url: imageUrl }
          }
        ]
      }
    ]
  });

  return parseJsonFromText(content);
};

export const generateOutfitRecommendations = async ({ items, context }) => {
  if (!env.openRouter.apiKey) {
    const selected = items.slice(0, Math.min(items.length, 3)).map((item) => item._id.toString());

    return [
      {
        outfit: selected,
        description: 'A balanced outfit built from your most relevant wardrobe pieces.'
      }
    ];
  }

  const content = await chatCompletion({
    model: env.openRouter.textModel,
    responseFormat: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: 'You are a professional stylist. Return strict JSON with an outfits array.'
      },
      {
        role: 'user',
        content: `User wardrobe:\n${JSON.stringify(items)}\n\nContext:\n- Occasion: ${context.occasion}\n- Time: ${context.timeOfDay}\n- Style: ${context.style}\n- User note: ${context.note || 'none'}\n\nRules:\n- Only use given wardrobe items\n- Ensure color coordination\n- Ensure realistic combinations\n\nReturn: { "outfits": [{ "outfit": ["item_id"], "description": "short explanation" }] }`
      }
    ]
  });

  const parsed = parseJsonFromText(content);
  return Array.isArray(parsed) ? parsed : parsed.outfits || [];
};

export const generateImageFromPrompt = async (prompt) => {
  const headers = requestHeaders();

  if (!headers) {
    return null;
  }

  const response = await fetch(`${env.openRouter.baseUrl}/images/generations`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: env.openRouter.imageModel,
      prompt,
      size: '1024x1024'
    })
  });

  if (!response.ok) {
    throw new Error(`OpenRouter image request failed: ${response.status}`);
  }

  const payload = await response.json();
  return payload.data?.[0]?.b64_json || null;
};

export const transcribeAudio = async (file) => {
  if (!env.openRouter.apiKey) {
    return '';
  }

  const form = new FormData();
  const blob = new Blob([file.buffer], { type: file.mimetype });
  form.append('file', blob, file.originalname || 'voice.webm');
  form.append('model', env.openRouter.audioModel);

  const response = await fetch(`${env.openRouter.baseUrl}/audio/transcriptions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.openRouter.apiKey}`
    },
    body: form
  });

  if (!response.ok) {
    throw new Error(`OpenRouter transcription failed: ${response.status}`);
  }

  const payload = await response.json();
  return payload.text || '';
};
