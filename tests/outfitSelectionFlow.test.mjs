import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildGeneratedOutfitCandidate,
  buildSelectedOutfitPayload,
  findExistingSavedOutfit
} from '../frontend/lib/server/outfitSelection.js';

test('buildGeneratedOutfitCandidate creates a local-only outfit candidate', () => {
  const candidate = buildGeneratedOutfitCandidate({
    items: [
      { id: 'top-1', category: 'tops' },
      { id: 'shoe-1', category: 'footwear' }
    ],
    description: 'Mayank Approved: Gym-ready and clean.',
    imageUrl: 'https://example.com/outfit.png'
  });

  assert.match(candidate.id, /^generated-/);
  assert.deepEqual(candidate.itemIds, ['top-1', 'shoe-1']);
  assert.equal(candidate.description, 'Mayank Approved: Gym-ready and clean.');
  assert.equal(candidate.imageUrl, 'https://example.com/outfit.png');
});

test('buildSelectedOutfitPayload keeps only the selected outfit data needed for persistence', () => {
  const payload = buildSelectedOutfitPayload({
    id: 'generated-123',
    items: [
      { id: 'top-1', category: 'tops' },
      { id: 'shoe-1', category: 'footwear' }
    ],
    description: 'Saved look',
    imageUrl: 'https://example.com/mannequin.png'
  });

  assert.deepEqual(payload, {
    items: [
      { id: 'top-1', category: 'tops' },
      { id: 'shoe-1', category: 'footwear' }
    ],
    itemIds: ['top-1', 'shoe-1'],
    description: 'Saved look',
    imageUrl: 'https://example.com/mannequin.png'
  });
});

test('findExistingSavedOutfit prevents duplicate inserts for the same outfit combination', () => {
  const existing = findExistingSavedOutfit(
    [
      {
        id: 'saved-1',
        items: [{ id: 'shoe-1' }, { id: 'top-1' }]
      }
    ],
    {
      items: [{ id: 'top-1' }, { id: 'shoe-1' }]
    }
  );

  assert.equal(existing?.id, 'saved-1');
});
