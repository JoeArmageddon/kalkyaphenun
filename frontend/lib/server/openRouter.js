const endpoint = 'https://openrouter.ai/api/v1/chat/completions';

const sleep = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

export const callOpenRouter = async (model, messages, options = {}) => {
  if (!process.env.OPENROUTER_API_KEY) {
    const error = new Error('OPENROUTER_API_KEY is missing.');
    error.statusCode = 500;
    throw error;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: options.temperature ?? 0.3,
      response_format: options.responseFormat,
      ...(options.modalities ? { modalities: options.modalities } : {}),
      ...(options.imageConfig ? { image_config: options.imageConfig } : {}),
      ...(options.stream !== undefined ? { stream: options.stream } : {})
    })
  });

  if (!response.ok) {
    const details = await response.text().catch(() => '');
    const error = new Error(`OpenRouter failed with ${response.status}${details ? `: ${details.slice(0, 180)}` : ''}`);
    error.statusCode = 502;
    throw error;
  }

  const payload = await response.json();

  if (options.raw) {
    return payload;
  }

  return payload.choices?.[0]?.message?.content || '';
};

export const callOpenRouterJson = async ({ model, messages, validate, retryMessage }) => {
  const run = async (extraMessages = []) => {
    const content = await callOpenRouter(model, [...messages, ...extraMessages], {
      responseFormat: { type: 'json_object' }
    });
    const cleaned = content.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    return validate ? validate(parsed) : parsed;
  };

  try {
    return await run();
  } catch (_error) {
    return run([
      {
        role: 'user',
        content: retryMessage || 'Return valid JSON only. No markdown. Match the requested schema exactly.'
      }
    ]);
  }
};

export const extractOpenRouterImageUrl = (payload) => {
  const imageUrl =
    payload?.choices?.[0]?.message?.images?.[0]?.image_url?.url ||
    payload?.choices?.[0]?.message?.image_url?.url ||
    payload?.data?.[0]?.url ||
    payload?.data?.[0]?.b64_json;

  if (!imageUrl) {
    throw new Error('OpenRouter image response did not include an image URL.');
  }

  return imageUrl.toString().startsWith('data:') || imageUrl.toString().startsWith('http')
    ? imageUrl.toString()
    : `data:image/png;base64,${imageUrl}`;
};

const imageAssetFromUrl = async (url) => {
  if (url.startsWith('data:')) {
    const [metadata, base64] = url.split(',');
    const contentType = metadata.match(/^data:(.+);base64$/)?.[1] || 'image/png';

    return {
      buffer: Buffer.from(base64, 'base64'),
      contentType
    };
  }

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Generated image download failed with ${response.status}`);
  }

  return {
    buffer: Buffer.from(await response.arrayBuffer()),
    contentType: response.headers.get('content-type') || 'image/png'
  };
};

const messagesFromImageRequest = ({ prompt, messages }) => {
  if (messages) {
    return messages;
  }

  return [
    {
      role: 'user',
      content: prompt
    }
  ];
};

export const generateImageWithOpenRouter = async ({ prompt, messages, aspectRatio = '1:1', label = 'image' }) => {
  const model = process.env.OPENROUTER_IMAGE_MODEL || 'google/gemini-2.5-flash-image';
  let lastError;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const payload = await callOpenRouter(model, messagesFromImageRequest({ prompt, messages }), {
        raw: true,
        modalities: ['image', 'text'],
        imageConfig: {
          aspect_ratio: aspectRatio,
          image_size: '1K'
        },
        stream: false,
        temperature: 0.2
      });

      return imageAssetFromUrl(extractOpenRouterImageUrl(payload));
    } catch (error) {
      lastError = error;
      console.error(`${label} generation attempt ${attempt} failed`, error);

      if (attempt < 3) {
        await sleep(1000 * attempt);
      }
    }
  }

  throw lastError;
};

export const transcribeWithOpenRouter = async (file) => {
  const format = audioFormatFromFile(file);
  const audio = Buffer.from(await file.arrayBuffer()).toString('base64');
  const model = process.env.OPENROUTER_AUDIO_MODEL || 'openai/gpt-audio-mini';
  const text = await callOpenRouter(
    model,
    [
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: 'This is a transcription task. Transcribe the audio exactly. Do not identify the speaker. Return only the words spoken.'
          },
          {
            type: 'input_audio',
            input_audio: {
              data: audio,
              format
            }
          }
        ]
      }
    ],
    {
      temperature: 0,
      stream: false
    }
  );

  return text.replace(/^["']|["']$/g, '').trim();
};

export const audioFormatFromFile = (file) => {
  const value = `${file.type || ''} ${file.name || ''}`.toLowerCase();

  if (value.includes('wav')) return 'wav';
  if (value.includes('mp3') || value.includes('mpeg')) return 'mp3';
  if (value.includes('m4a')) return 'm4a';
  if (value.includes('ogg')) return 'ogg';
  if (value.includes('flac')) return 'flac';
  if (value.includes('aac')) return 'aac';
  if (value.includes('webm')) return 'webm';

  return 'wav';
};
