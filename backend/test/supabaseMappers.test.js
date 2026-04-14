import assert from 'node:assert/strict';
import test from 'node:test';

import { mapClothingRow, mapOutfitRow } from '../src/repositories/supabaseMappers.js';

test('maps Supabase clothing rows into wardrobe items', () => {
  const item = mapClothingRow({
    id: 'item-1',
    image_url: 'https://example.com/shirt.jpg',
    category: 'shirt',
    color: 'white',
    fit: 'regular',
    style: 'clean',
    occasion_tags: ['college'],
    season: ['all'],
    mannequin_image_url: 'https://example.com/mannequin.jpg',
    created_at: '2026-04-13T00:00:00.000Z'
  });

  assert.deepEqual(item, {
    _id: 'item-1',
    id: 'item-1',
    imageUrl: 'https://example.com/shirt.jpg',
    category: 'shirt',
    color: 'white',
    fit: 'regular',
    style: 'clean',
    occasionTags: ['college'],
    season: ['all'],
    mannequinImageUrl: 'https://example.com/mannequin.jpg',
    createdAt: '2026-04-13T00:00:00.000Z'
  });
});

test('maps Supabase outfit rows into outfit history objects', () => {
  const outfit = mapOutfitRow({
    id: 'outfit-1',
    item_ids: ['item-1', 'item-2'],
    description: 'Clean gym outfit.',
    context: { occasion: 'Gym' },
    persona_tag: 'Mayank Approved',
    image_url: 'https://example.com/outfit.jpg',
    is_favorite: true,
    created_at: '2026-04-13T00:00:00.000Z'
  });

  assert.equal(outfit._id, 'outfit-1');
  assert.deepEqual(outfit.itemIds, ['item-1', 'item-2']);
  assert.equal(outfit.imageUrl, 'https://example.com/outfit.jpg');
  assert.equal(outfit.isFavorite, true);
});
