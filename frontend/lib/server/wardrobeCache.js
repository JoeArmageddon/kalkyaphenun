const cache = new Map();
const TTL_MS = 60 * 1000;

export const getCachedWardrobe = async (userId, loader) => {
  const entry = cache.get(userId);

  if (entry && entry.expiresAt > Date.now()) {
    return entry.items;
  }

  const items = await loader();
  cache.set(userId, {
    items,
    expiresAt: Date.now() + TTL_MS
  });
  return items;
};

export const invalidateWardrobeCache = (userId) => {
  cache.delete(userId);
};
