import assert from 'node:assert/strict';
import test from 'node:test';

import { normalizeWardrobeDataset, parseJsonPayload } from '../scripts/seedWardrobe.mjs';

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
