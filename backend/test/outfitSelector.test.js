import assert from 'node:assert/strict';
import test from 'node:test';

import {
  applyMayankPersona,
  filterWardrobeForContext,
  summarizeOutfitItem
} from '../src/domain/outfitSelector.js';

const wardrobe = [
  {
    _id: 'shirt-1',
    category: 'shirt',
    color: 'white',
    fit: 'regular',
    style: 'clean',
    occasionTags: ['college', 'office'],
    season: ['summer']
  },
  {
    _id: 'kurta-1',
    category: 'kurta',
    color: 'yellow',
    fit: 'relaxed',
    style: 'flashy',
    occasionTags: ['wedding', 'haldi'],
    season: ['spring']
  },
  {
    _id: 'joggers-1',
    category: 'joggers',
    color: 'black',
    fit: 'athletic',
    style: 'comfy',
    occasionTags: ['gym'],
    season: ['all']
  }
];

test('filters wardrobe by occasion and keeps all-season items as fallback matches', () => {
  const items = filterWardrobeForContext(wardrobe, {
    occasion: 'Gym',
    season: 'winter',
    style: 'comfy'
  });

  assert.deepEqual(
    items.map((item) => item._id),
    ['joggers-1']
  );
});

test('keeps matching wedding sub-occasion items when occasion contains extra context', () => {
  const items = filterWardrobeForContext(wardrobe, {
    occasion: 'Wedding Haldi',
    season: 'spring',
    style: 'flashy'
  });

  assert.deepEqual(
    items.map((item) => item._id),
    ['kurta-1']
  );
});

test('applies Mayank persona without losing stylist description', () => {
  const outfits = applyMayankPersona([
    {
      outfit: ['shirt-1', 'joggers-1'],
      description: 'A clean white shirt grounded with black joggers.'
    }
  ]);

  assert.equal(outfits[0].personaTag, 'Mayank Approved');
  assert.match(outfits[0].description, /athletic/i);
  assert.match(outfits[0].description, /minimal/i);
  assert.match(outfits[0].description, /clean white shirt/);
});

test('summarizes clothing items for mannequin prompts', () => {
  assert.equal(
    summarizeOutfitItem(wardrobe[0]),
    'white regular shirt with clean styling'
  );
});
