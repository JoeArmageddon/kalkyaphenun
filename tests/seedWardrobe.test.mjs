import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { normalizeOccasionDataset, normalizeWardrobeDataset, parseJsonPayload } from '../scripts/seedWardrobe.mjs';

test('parseJsonPayload extracts JSON arrays from fenced model output', () => {
  const parsed = parseJsonPayload('```json\n[{"name":"White Tee"}]\n```');
  assert.deepEqual(parsed, [{ name: 'White Tee' }]);
});

test('normalizeWardrobeDataset validates and normalizes required item fields', () => {
  const items = normalizeWardrobeDataset([
    {
      name: 'White Oversized Tee',
      category: 'TOPS',
      subcategory: 'oversized t-shirt',
      color: 'white',
      fit: 'oversized',
      style: 'clean',
      formality: 'Casual',
      layering: 'Base',
      weather: ['Summer', 'All'],
      aesthetic: 'minimal',
      occasion_tags: ['College', 'Date'],
      season: ['Summer', 'All']
    }
  ]);

  assert.deepEqual(items, [
    {
      name: 'White Oversized Tee',
      category: 'tops',
      subcategory: 'oversized t-shirt',
      color: 'white',
      fit: 'oversized',
      style: 'clean',
      formality: 'casual',
      layering: 'base',
      weather: ['summer', 'all'],
      aesthetic: 'minimal',
      occasion_tags: ['college', 'date'],
      season: ['summer', 'all']
    }
  ]);
});

test('normalizeWardrobeDataset rejects items missing required fields', () => {
  assert.throws(
    () =>
      normalizeWardrobeDataset([
        {
          name: 'Broken Item',
          category: 'tops'
        }
      ]),
    /missing required field/i
  );
});

test('normalizeOccasionDataset deduplicates and standardizes occasion records', () => {
  const occasions = normalizeOccasionDataset([
    {
      occasion: 'College Hangout',
      vibe: 'easygoing',
      formality: 'Casual',
      allowed_categories: ['tops', 'bottoms', 'footwear'],
      avoid: ['formal shoes'],
      color_preference: 'light neutrals',
      notes: 'Keep it relaxed.'
    },
    {
      occasion: ' college hangout ',
      vibe: 'relaxed',
      formality: 'casual',
      allowed_categories: ['tops', 'bottoms', 'footwear'],
      avoid: ['formal shoes'],
      color_preference: 'light neutrals',
      notes: 'Duplicate spelling.'
    }
  ]);

  assert.equal(occasions.length, 1);
  assert.equal(occasions[0].occasion, 'college hangout');
  assert.equal(occasions[0].formality, 'casual');
});

test('occasion config file contains at least 120 normalized occasions', () => {
  const occasions = JSON.parse(readFileSync(new URL('../config/occasions.json', import.meta.url), 'utf8'));
  const normalized = normalizeOccasionDataset(occasions);

  assert.ok(normalized.length >= 120);
  assert.equal(new Set(normalized.map((item) => item.occasion)).size, normalized.length);
});
