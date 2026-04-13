import axios from 'axios';

import { parseJsonPayload, normalizeWardrobeDataset } from './validation.mjs';
import { wardrobeDatasetPrompt } from './prompts.mjs';

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';
const TEXT_MODEL = process.env.OPENROUTER_TEXT_MODEL || 'openai/gpt-4o-mini';
const IMAGE_MODEL = process.env.OPENROUTER_IMAGE_MODEL || 'google/gemini-2.5-flash-image';

const requireEnv = (name) => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required`);
  }

  return value;
};

const openRouterHeaders = () => ({
  Authorization: `Bearer ${requireEnv('OPENROUTER_API_KEY')}`,
  'Content-Type': 'application/json'
});

const sleep = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const callOpenRouterChat = async ({ model, messages }) => {
  const response = await axios.post(
    OPENROUTER_CHAT_URL,
    {
      model,
      messages,
      temperature: 0.35
    },
    {
      headers: openRouterHeaders(),
      timeout: 120000
    }
  );

  return response.data?.choices?.[0]?.message?.content || '';
};

export const generateWardrobe = async () => {
  const itemsByName = new Map();

  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const missing = 40 - itemsByName.size;
    const prompt =
      attempt === 1
        ? wardrobeDatasetPrompt
        : `${wardrobeDatasetPrompt}

Previous responses produced ${itemsByName.size} valid unique items. Return exactly ${missing} additional non-duplicate items only.
Existing names to avoid:
${JSON.stringify([...itemsByName.keys()])}`;

    const content = await callOpenRouterChat({
      model: TEXT_MODEL,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    });

    normalizeWardrobeDataset(parseJsonPayload(content)).forEach((item) => {
      itemsByName.set(item.name.toLowerCase(), item);
    });

    if (itemsByName.size >= 40) {
      return [...itemsByName.values()].slice(0, 40);
    }
  }

  throw new Error(`Expected 40 wardrobe items, received ${itemsByName.size}`);
};

const downloadImage = async (url) => {
  const response = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 120000
  });

  return {
    buffer: Buffer.from(response.data),
    contentType: response.headers['content-type'] || 'image/png'
  };
};

const imageFromUrl = async (url) => {
  if (url.startsWith('data:')) {
    const [metadata, base64] = url.split(',');
    const contentType = metadata.match(/^data:(.+);base64$/)?.[1] || 'image/png';
    return {
      buffer: Buffer.from(base64, 'base64'),
      contentType
    };
  }

  return downloadImage(url);
};

const imageFromGenerationResponse = async (payload) => {
  const imageUrl = payload?.choices?.[0]?.message?.images?.[0]?.image_url?.url;

  if (!imageUrl) {
    throw new Error('OpenRouter image response did not include message.images[0].image_url.url');
  }

  return imageFromUrl(imageUrl);
};

const generateImageOnce = async (prompt) => {
  const response = await axios.post(
    OPENROUTER_CHAT_URL,
    {
      model: IMAGE_MODEL,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      modalities: ['image', 'text'],
      image_config: {
        aspect_ratio: '1:1',
        image_size: '1K'
      },
      stream: false
    },
    {
      headers: openRouterHeaders(),
      timeout: 180000
    }
  );

  return imageFromGenerationResponse(response.data);
};

export const generateImage = async (prompt, label = 'image') => {
  let lastError;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await generateImageOnce(prompt);
    } catch (error) {
      lastError = error;
      console.warn(`${label} generation attempt ${attempt} failed: ${error.message}`);

      if (attempt < 3) {
        await sleep(1000 * attempt);
      }
    }
  }

  throw lastError;
};
