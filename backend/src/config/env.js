import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().default(4000),
  CLIENT_ORIGIN: z.string().default('http://localhost:3000'),
  SUPABASE_URL: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  SUPABASE_BUCKET: z.string().default('wardrobe-assets'),
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_BASE_URL: z.string().url().default('https://openrouter.ai/api/v1'),
  OPENROUTER_TEXT_MODEL: z.string().default('openai/gpt-4o-mini'),
  OPENROUTER_VISION_MODEL: z.string().default('openai/gpt-4o'),
  OPENROUTER_IMAGE_MODEL: z.string().default('openai/gpt-image-1'),
  OPENROUTER_AUDIO_MODEL: z.string().default('openai/whisper-1')
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  nodeEnv: parsed.data.NODE_ENV,
  port: parsed.data.PORT,
  clientOrigin: parsed.data.CLIENT_ORIGIN,
  supabase: {
    url: parsed.data.SUPABASE_URL,
    serviceRoleKey: parsed.data.SUPABASE_SERVICE_ROLE_KEY,
    bucket: parsed.data.SUPABASE_BUCKET
  },
  openRouter: {
    apiKey: parsed.data.OPENROUTER_API_KEY,
    baseUrl: parsed.data.OPENROUTER_BASE_URL,
    textModel: parsed.data.OPENROUTER_TEXT_MODEL,
    visionModel: parsed.data.OPENROUTER_VISION_MODEL,
    imageModel: parsed.data.OPENROUTER_IMAGE_MODEL,
    audioModel: parsed.data.OPENROUTER_AUDIO_MODEL
  }
};
