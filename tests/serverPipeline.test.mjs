import assert from 'node:assert/strict';
import test from 'node:test';

import { removeLatestOutfit } from '../frontend/lib/api.js';
import { mapClothingRow } from '../frontend/lib/server/mappers.js';
import { audioFormatFromFile, extractOpenRouterImageUrl } from '../frontend/lib/server/openRouter.js';
import { filterWardrobeItems } from '../frontend/lib/server/outfitFiltering.js';
import { storagePathFromPublicUrl } from '../frontend/lib/server/storagePaths.js';

test('mapClothingRow preserves subcategory for product-level outfit prompts', () => {
  const row = {
    id: 'item-1',
    user_id: 'user-1',
    image_url: 'https://example.com/product.png',
    mannequin_url: 'https://example.com/mannequin.png',
    category: 'tops',
    subcategory: 'zipper polo',
    color: 'black',
    fit: 'regular',
    style: 'clean',
    occasion_tags: ['date'],
    season: ['all'],
    created_at: '2026-04-14T00:00:00Z'
  };

  assert.equal(mapClothingRow(row).subcategory, 'zipper polo');
});

test('extractOpenRouterImageUrl reads image URL from OpenRouter multimodal responses', () => {
  const payload = {
    choices: [
      {
        message: {
          images: [
            {
              image_url: {
                url: 'data:image/png;base64,abc123'
              }
            }
          ]
        }
      }
    ]
  };

  assert.equal(extractOpenRouterImageUrl(payload), 'data:image/png;base64,abc123');
});

test('filterWardrobeItems maps Indian wedding contexts to ethnic wardrobe tags', () => {
  const items = [
    { id: 'ethnic-1', occasionTags: ['ethnic', 'festival'], season: ['all'] },
    { id: 'gym-1', occasionTags: ['gym'], season: ['all'] },
    { id: 'office-1', occasionTags: ['office'], season: ['all'] }
  ];

  const filtered = filterWardrobeItems(items, { occasion: 'Wedding Haldi', season: 'all' });

  assert.deepEqual(
    filtered.map((item) => item.id),
    ['ethnic-1']
  );
});

test('audioFormatFromFile prefers browser recording metadata when transcribing voice', () => {
  assert.equal(audioFormatFromFile({ type: 'audio/wav', name: 'voice' }), 'wav');
  assert.equal(audioFormatFromFile({ type: 'audio/webm;codecs=opus', name: 'voice.webm' }), 'webm');
});

test('storagePathFromPublicUrl extracts bucket-relative path from Supabase public URLs', () => {
  const url = 'https://example.supabase.co/storage/v1/object/public/clothing-images/outfits/look-1.png';

  assert.equal(storagePathFromPublicUrl(url), 'outfits/look-1.png');
  assert.equal(storagePathFromPublicUrl('https://example.com/not-storage.png'), null);
});

test('removeLatestOutfit updates cached looks without touching other entries', () => {
  const store = new Map();
  global.window = {
    localStorage: {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value)
    }
  };

  window.localStorage.setItem(
    'kal-kya-pehnun-latest-outfits',
    JSON.stringify([
      { id: 'look-1', description: 'First' },
      { _id: 'look-2', description: 'Second' }
    ])
  );

  removeLatestOutfit('look-2');

  assert.deepEqual(JSON.parse(window.localStorage.getItem('kal-kya-pehnun-latest-outfits')), [{ id: 'look-1', description: 'First' }]);

  delete global.window;
});
