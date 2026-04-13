import 'dotenv/config';

import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

import { generateImage, generateWardrobe } from './seedWardrobe/openRouterClient.mjs';
import { createMannequinPrompt, createProductPrompt } from './seedWardrobe/prompts.mjs';
import { ensureDemoUser, getSupabase, insertItem, uploadToSupabase } from './seedWardrobe/supabaseSeed.mjs';
import { normalizeWardrobeDataset, parseJsonPayload } from './seedWardrobe/validation.mjs';

const DEMO_USER_ID = process.env.DEMO_USER_ID || '00000000-0000-4000-8000-000000000001';
const DEMO_USER_EMAIL = process.env.DEMO_USER_EMAIL || 'demo@kal-kya-pehnun.local';

const formatError = (error) => {
  if (error.response) {
    return `${error.message} (${error.response.status})`;
  }

  return error.message || 'Unknown error';
};

const processItem = async ({ supabase, item, index }) => {
  console.log(`[${index + 1}/40] Generating ${item.name}`);

  const productImage = await generateImage(createProductPrompt(item), `${item.name} product`);
  const mannequinImage = await generateImage(createMannequinPrompt(item), `${item.name} mannequin`);
  const basePath = `${DEMO_USER_ID}/seed/${Date.now()}-${randomUUID()}`;

  const productImageUrl = await uploadToSupabase({
    supabase,
    buffer: productImage.buffer,
    contentType: productImage.contentType,
    path: `${basePath}-product.png`
  });
  const mannequinImageUrl = await uploadToSupabase({
    supabase,
    buffer: mannequinImage.buffer,
    contentType: mannequinImage.contentType,
    path: `${basePath}-mannequin.png`
  });

  const inserted = await insertItem({
    supabase,
    userId: DEMO_USER_ID,
    item,
    productImageUrl,
    mannequinImageUrl
  });

  console.log(`[${index + 1}/40] Inserted ${item.name} (${inserted.id})`);
  return inserted;
};

export const seedWardrobe = async () => {
  const supabase = getSupabase();
  await ensureDemoUser({ supabase, userId: DEMO_USER_ID, email: DEMO_USER_EMAIL });

  const wardrobe = await generateWardrobe();
  const created = [];

  for (const [index, item] of wardrobe.entries()) {
    try {
      created.push(await processItem({ supabase, item, index }));
    } catch (error) {
      console.error(`[${index + 1}/40] Failed ${item.name}: ${error.message}`);
    }
  }

  console.log(`Created ${created.length} wardrobe items successfully`);
  return created;
};

export { generateWardrobe, generateImage, uploadToSupabase, insertItem, normalizeWardrobeDataset, parseJsonPayload };

const isMain = process.argv[1] === fileURLToPath(import.meta.url);

if (isMain) {
  seedWardrobe().catch((error) => {
    console.error(formatError(error));
    process.exit(1);
  });
}
