import 'dotenv/config';

import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateImage, generateOccasionDataset, generateWardrobe } from './seedWardrobe/openRouterClient.mjs';
import { createMannequinPrompt, createProductPrompt } from './seedWardrobe/prompts.mjs';
import { clearWardrobeForUser, ensureDemoUser, getSupabase, insertItem, uploadToSupabase } from './seedWardrobe/supabaseSeed.mjs';
import { normalizeOccasionDataset, normalizeWardrobeDataset, parseJsonPayload } from './seedWardrobe/validation.mjs';

const DEMO_USER_ID = process.env.DEMO_USER_ID || '00000000-0000-4000-8000-000000000001';
const DEMO_USER_EMAIL = process.env.DEMO_USER_EMAIL || 'demo@kal-kya-pehnun.local';
const ROOT = path.dirname(fileURLToPath(new URL('.', import.meta.url)));
const OCCASIONS_CONFIG_PATH = path.join(ROOT, 'config', 'occasions.json');

const formatError = (error) => {
  if (error.response) {
    return `${error.message} (${error.response.status})`;
  }

  return error.message || 'Unknown error';
};

const runWithConcurrency = async (items, worker, concurrency = 3) => {
  const results = [];
  let cursor = 0;

  const runNext = async () => {
    const index = cursor;
    cursor += 1;

    if (index >= items.length) {
      return;
    }

    results[index] = await worker(items[index], index);
    await runNext();
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => runNext()));
  return results.filter(Boolean);
};

export const generateOccasionsConfig = async () => {
  const occasions = normalizeOccasionDataset(await generateOccasionDataset());
  mkdirSync(path.dirname(OCCASIONS_CONFIG_PATH), { recursive: true });
  writeFileSync(OCCASIONS_CONFIG_PATH, `${JSON.stringify(occasions, null, 2)}\n`, 'utf8');
  return occasions;
};

const processItem = async ({ supabase, item, index }) => {
  console.log(`[${index + 1}/150] Generating ${item.name}`);

  const [productImage, mannequinImage] = await Promise.all([
    generateImage(createProductPrompt(item), `${item.name} product`, 2),
    generateImage(createMannequinPrompt(item), `${item.name} mannequin`, 2)
  ]);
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

  console.log(`[${index + 1}/150] Inserted ${item.name} (${inserted.id})`);
  return inserted;
};

export const seedWardrobe = async () => {
  const supabase = getSupabase();
  await ensureDemoUser({ supabase, userId: DEMO_USER_ID, email: DEMO_USER_EMAIL });
  await clearWardrobeForUser({ supabase, userId: DEMO_USER_ID });

  const wardrobe = await generateWardrobe();
  const created = await runWithConcurrency(
    wardrobe,
    async (item, index) => {
      try {
        return await processItem({ supabase, item, index });
      } catch (error) {
        console.error(`[${index + 1}/150] Failed ${item.name}: ${error.message}`);
        return null;
      }
    },
    3
  );

  console.log('Wardrobe seeded successfully');
  console.log(`Created ${created.length} wardrobe items successfully`);
  return created;
};

export { generateWardrobe, generateImage, uploadToSupabase, insertItem, normalizeOccasionDataset, normalizeWardrobeDataset, parseJsonPayload };

const isMain = process.argv[1] === fileURLToPath(import.meta.url);

if (isMain) {
  seedWardrobe().catch((error) => {
    console.error(formatError(error));
    process.exit(1);
  });
}
