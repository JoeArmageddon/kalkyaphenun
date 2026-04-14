import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { removeLatestOutfit } from '../frontend/lib/api.js';
import { buildBroaderOccasionConfig, normalizeOccasionConfigForGeneration } from '../frontend/lib/server/outfitGenerationConfig.js';
import { mapClothingRow } from '../frontend/lib/server/mappers.js';
import { audioFormatFromFile, extractOpenRouterImageUrl } from '../frontend/lib/server/openRouter.js';
import { buildOutfitSignature, filterWardrobeItems, validateOutfitItems } from '../frontend/lib/server/outfitFiltering.js';
import { selectDiversePlans } from '../frontend/lib/server/outfitPlanDiversity.js';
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
    {
      id: 'ethnic-1',
      category: 'tops',
      subcategory: 'kurta',
      occasionTags: ['ethnic', 'festival'],
      season: ['all'],
      formality: 'traditional',
      weather: ['warm'],
      aesthetic: 'heritage',
      color: 'yellow'
    },
    {
      id: 'ethnic-2',
      category: 'bottoms',
      subcategory: 'churidar',
      occasionTags: ['ethnic', 'festival'],
      season: ['all'],
      formality: 'traditional',
      weather: ['warm'],
      aesthetic: 'heritage',
      color: 'white'
    },
    {
      id: 'ethnic-3',
      category: 'footwear',
      subcategory: 'jutti',
      occasionTags: ['ethnic', 'festival'],
      season: ['all'],
      formality: 'traditional',
      weather: ['warm'],
      aesthetic: 'heritage',
      color: 'tan'
    },
    {
      id: 'gym-1',
      category: 'footwear',
      subcategory: 'trainer',
      occasionTags: ['gym'],
      season: ['all'],
      formality: 'casual',
      weather: ['warm'],
      aesthetic: 'sporty',
      color: 'black'
    },
    {
      id: 'office-1',
      category: 'tops',
      subcategory: 'dress shirt',
      occasionTags: ['office'],
      season: ['all'],
      formality: 'formal',
      weather: ['mild'],
      aesthetic: 'tailored',
      color: 'blue'
    }
  ];

  const filtered = filterWardrobeItems(items, {
    occasion: 'Wedding Haldi',
    season: 'summer',
    occasionConfig: {
      occasion: 'wedding haldi',
      vibe: 'bright',
      formality: 'traditional',
      allowed_categories: ['tops', 'bottoms', 'footwear'],
      avoid: ['black'],
      color_preference: 'yellow and soft neutrals',
      notes: 'Daytime ceremony'
    },
    history: [{ itemIds: ['ethnic-1', 'ethnic-2', 'ethnic-3'] }]
  });

  assert.deepEqual(
    new Set(filtered.map((item) => item.id)),
    new Set(['ethnic-1', 'ethnic-2', 'ethnic-3'])
  );
});

test('filterWardrobeItems keeps essential category coverage for outfit generation', () => {
  const items = [
    ...Array.from({ length: 18 }, (_, index) => ({
      id: `top-${index}`,
      category: 'tops',
      subcategory: 'polo',
      occasionTags: ['date'],
      season: ['all'],
      formality: 'smart',
      weather: ['mild'],
      aesthetic: 'clean',
      style: 'clean',
      color: `top-${index}`
    })),
    ...Array.from({ length: 12 }, (_, index) => ({
      id: `bottom-${index}`,
      category: 'bottoms',
      subcategory: 'chinos',
      occasionTags: ['date'],
      season: ['all'],
      formality: 'smart',
      weather: ['mild'],
      aesthetic: 'clean',
      style: 'clean',
      color: `bottom-${index}`
    })),
    {
      id: 'shoe-1',
      category: 'footwear',
      subcategory: 'loafers',
      occasionTags: ['office', 'interview'],
      season: ['all'],
      formality: 'formal',
      weather: ['mild'],
      aesthetic: 'classic',
      style: 'formal',
      color: 'brown'
    }
  ];

  const filtered = filterWardrobeItems(items, {
    occasion: 'date at 5 pm',
    season: 'spring',
    style: 'clean',
    occasionConfig: {
      occasion: 'date at the park',
      vibe: 'charming and relaxed',
      formality: 'smart',
      allowed_categories: ['tops', 'bottoms', 'footwear', 'accessories'],
      avoid: ['sweatpants', 'flip-flops'],
      color_preference: 'neutral tones',
      notes: 'A smart-casual look works best.'
    },
    history: []
  });

  assert.ok(filtered.some((item) => item.category === 'footwear'));
  assert.ok(filtered.some((item) => item.category === 'tops'));
  assert.ok(filtered.some((item) => item.category === 'bottoms'));
});

test('filterWardrobeItems prefers non-traditional footwear for smart date looks', () => {
  const items = [
    {
      id: 'top-1',
      category: 'tops',
      subcategory: 'polo',
      occasionTags: ['date'],
      season: ['all'],
      formality: 'smart',
      weather: ['mild'],
      aesthetic: 'clean',
      style: 'clean',
      color: 'navy'
    },
    {
      id: 'bottom-1',
      category: 'bottoms',
      subcategory: 'chinos',
      occasionTags: ['date'],
      season: ['all'],
      formality: 'smart',
      weather: ['mild'],
      aesthetic: 'clean',
      style: 'clean',
      color: 'beige'
    },
    {
      id: 'shoe-ethnic',
      category: 'footwear',
      subcategory: 'ethnic footwear',
      occasionTags: ['wedding', 'mehendi'],
      season: ['all'],
      formality: 'formal',
      weather: ['mild'],
      aesthetic: 'ethnic',
      style: 'traditional',
      color: 'gold'
    },
    {
      id: 'shoe-loafer',
      category: 'footwear',
      subcategory: 'loafers',
      occasionTags: ['office', 'interview'],
      season: ['all'],
      formality: 'formal',
      weather: ['mild'],
      aesthetic: 'classic',
      style: 'formal',
      color: 'tan'
    }
  ];

  const filtered = filterWardrobeItems(items, {
    occasion: 'date at 5 pm',
    season: 'spring',
    style: 'clean',
    occasionConfig: {
      occasion: 'date at the park',
      vibe: 'charming and relaxed',
      formality: 'smart',
      allowed_categories: ['tops', 'bottoms', 'footwear'],
      avoid: ['sweatpants', 'flip-flops'],
      color_preference: 'neutral tones',
      notes: 'A smart-casual look works best.'
    },
    history: []
  });

  const footwear = filtered.filter((item) => item.category === 'footwear');
  assert.equal(footwear[0]?.id, 'shoe-loafer');
});

test('filterWardrobeItems does not remove all footwear for avoid phrase casual shoes', () => {
  const items = [
    {
      id: 'shoe-formal',
      category: 'footwear',
      subcategory: 'formal shoes',
      occasionTags: ['office'],
      season: ['all'],
      formality: 'formal',
      weather: ['all'],
      aesthetic: 'business',
      style: 'formal',
      color: 'brown'
    },
    {
      id: 'shoe-casual',
      category: 'footwear',
      subcategory: 'casual shoes',
      occasionTags: ['errands'],
      season: ['all'],
      formality: 'casual',
      weather: ['all'],
      aesthetic: 'casual',
      style: 'casual',
      color: 'white'
    },
    {
      id: 'top-1',
      category: 'tops',
      subcategory: 'kurta',
      occasionTags: ['haldi'],
      season: ['all'],
      formality: 'traditional',
      weather: ['all'],
      aesthetic: 'ethnic',
      style: 'traditional',
      color: 'yellow'
    },
    {
      id: 'bottom-1',
      category: 'bottoms',
      subcategory: 'churidar',
      occasionTags: ['haldi'],
      season: ['all'],
      formality: 'traditional',
      weather: ['all'],
      aesthetic: 'ethnic',
      style: 'traditional',
      color: 'cream'
    }
  ];

  const filtered = filterWardrobeItems(items, {
    occasion: 'haldi reception',
    occasionConfig: {
      formality: 'traditional',
      allowed_categories: ['tops', 'bottoms', 'footwear'],
      avoid: ['casual shoes']
    },
    requireOccasionMatch: false
  });

  assert.ok(filtered.some((item) => item.id === 'shoe-formal'));
  assert.ok(!filtered.some((item) => item.id === 'shoe-casual'));
});

test('normalizeOccasionConfigForGeneration adds footwear to incomplete allowed categories', () => {
  const config = normalizeOccasionConfigForGeneration({
    occasion: 'haldi ceremony',
    allowed_categories: ['tops', 'bottoms', 'accessories'],
    avoid: ['casual shoes']
  });

  assert.deepEqual(config.allowed_categories, ['tops', 'bottoms', 'accessories', 'footwear']);
});

test('buildBroaderOccasionConfig opens the full styling category set for fallback', () => {
  const config = buildBroaderOccasionConfig({
    occasion: 'haldi ceremony',
    allowed_categories: ['tops', 'bottoms'],
    notes: 'Festive styling.'
  });

  assert.deepEqual(config.allowed_categories, ['tops', 'bottoms', 'outerwear', 'footwear', 'accessories']);
  assert.match(config.notes, /best available wardrobe options/i);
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

test('validateOutfitItems rejects missing footwear and color clashes', () => {
  const invalid = validateOutfitItems(
    [
      { id: '1', category: 'tops', subcategory: 'party shirt', color: 'neon green', fit: 'regular' },
      { id: '2', category: 'bottoms', subcategory: 'trousers', color: 'hot pink', fit: 'regular' }
    ],
    {
      occasion: 'party night',
      vibe: 'loud',
      formality: 'smart',
      allowed_categories: ['tops', 'bottoms', 'footwear'],
      avoid: ['neon green with hot pink'],
      color_preference: 'one bold accent only',
      notes: 'Night social'
    }
  );

  assert.equal(invalid.valid, false);
  assert.match(invalid.reasons.join(' '), /footwear/i);
  assert.match(invalid.reasons.join(' '), /color/i);
});

test('buildOutfitSignature is order-independent', () => {
  assert.equal(buildOutfitSignature([{ id: 'b' }, { id: 'a' }]), buildOutfitSignature([{ id: 'a' }, { id: 'b' }]));
});

test('selectDiversePlans prefers plans with less item overlap', () => {
  const itemIndex = new Map([
    ['top-1', { id: 'top-1', category: 'tops' }],
    ['top-2', { id: 'top-2', category: 'tops' }],
    ['top-3', { id: 'top-3', category: 'tops' }],
    ['bottom-1', { id: 'bottom-1', category: 'bottoms' }],
    ['bottom-2', { id: 'bottom-2', category: 'bottoms' }],
    ['bottom-3', { id: 'bottom-3', category: 'bottoms' }],
    ['shoe-1', { id: 'shoe-1', category: 'footwear' }],
    ['shoe-2', { id: 'shoe-2', category: 'footwear' }],
    ['shoe-3', { id: 'shoe-3', category: 'footwear' }]
  ]);

  const selected = selectDiversePlans(
    [
      { outfit: ['top-1', 'bottom-1', 'shoe-1'], description: 'Look 1' },
      { outfit: ['top-1', 'bottom-1', 'shoe-2'], description: 'Look 2' },
      { outfit: ['top-2', 'bottom-2', 'shoe-2'], description: 'Look 3' },
      { outfit: ['top-3', 'bottom-3', 'shoe-3'], description: 'Look 4' }
    ],
    itemIndex,
    3
  );

  const descriptions = selected.map((plan) => plan.description);
  assert.ok(descriptions.includes('Look 1'));
  assert.ok(descriptions.includes('Look 3'));
  assert.ok(descriptions.includes('Look 4'));
  assert.ok(!descriptions.includes('Look 2'));
});

test('loadOccasionConfigs reads the repo config even when cwd is frontend', async () => {
  const originalCwd = process.cwd();
  const frontendDir = fileURLToPath(new URL('../frontend/', import.meta.url));
  const moduleUrl = new URL(`../frontend/lib/server/occasionConfig.js?cwd-test=${Date.now()}`, import.meta.url);

  process.chdir(frontendDir);

  try {
    const { loadOccasionConfigs } = await import(moduleUrl.href);
    const configs = loadOccasionConfigs();

    assert.ok(configs.length >= 120);
  } finally {
    process.chdir(originalCwd);
  }
});
