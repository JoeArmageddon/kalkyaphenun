import { randomUUID } from 'node:crypto';

import { buildOutfitSignature } from './outfitFiltering.js';

export const buildGeneratedOutfitCandidate = ({ items, description, imageUrl }) => {
  const tempId = `generated-${randomUUID()}`;

  return {
    id: tempId,
    _id: tempId,
    items,
    itemIds: items.map((item) => item.id || item._id).filter(Boolean),
    description,
    imageUrl,
    personaTag: description?.includes('Mayank Approved') ? 'Mayank Approved' : undefined
  };
};

export const buildSelectedOutfitPayload = (outfit = {}) => ({
  items: outfit.items || [],
  itemIds: (outfit.items || []).map((item) => item.id || item._id).filter(Boolean),
  description: outfit.description || '',
  imageUrl: outfit.imageUrl || null
});

export const findExistingSavedOutfit = (history = [], outfit = {}) => {
  const targetSignature = buildOutfitSignature(outfit.items || []);

  if (!targetSignature) {
    return null;
  }

  return history.find((savedOutfit) => buildOutfitSignature(savedOutfit.items || []) === targetSignature) || null;
};
