export const mapClothingRow = (row) => ({
  _id: row.id,
  id: row.id,
  imageUrl: row.image_url,
  category: row.category,
  color: row.color,
  fit: row.fit,
  style: row.style,
  occasionTags: row.occasion_tags || [],
  season: row.season || [],
  mannequinImageUrl: row.mannequin_image_url || undefined,
  createdAt: row.created_at
});

export const mapOutfitRow = (row) => ({
  _id: row.id,
  id: row.id,
  itemIds: row.item_ids || [],
  description: row.description,
  context: row.context || {},
  personaTag: row.persona_tag,
  imageUrl: row.image_url || undefined,
  isFavorite: Boolean(row.is_favorite),
  createdAt: row.created_at
});

export const toClothingRow = (item) => ({
  image_url: item.imageUrl,
  category: item.category,
  color: item.color,
  fit: item.fit,
  style: item.style,
  occasion_tags: item.occasionTags || [],
  season: item.season || [],
  mannequin_image_url: item.mannequinImageUrl
});

export const toClothingUpdateRow = (updates) => ({
  ...(updates.category !== undefined ? { category: updates.category } : {}),
  ...(updates.color !== undefined ? { color: updates.color } : {}),
  ...(updates.fit !== undefined ? { fit: updates.fit } : {}),
  ...(updates.style !== undefined ? { style: updates.style } : {}),
  ...(updates.occasionTags !== undefined ? { occasion_tags: updates.occasionTags } : {}),
  ...(updates.season !== undefined ? { season: updates.season } : {}),
  ...(updates.mannequinImageUrl !== undefined ? { mannequin_image_url: updates.mannequinImageUrl } : {})
});
