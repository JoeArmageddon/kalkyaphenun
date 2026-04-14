export const mapClothingRow = (row) => ({
  id: row.id,
  _id: row.id,
  userId: row.user_id,
  imageUrl: row.image_url,
  mannequinUrl: row.mannequin_url,
  mannequinImageUrl: row.mannequin_url,
  category: row.category,
  subcategory: row.subcategory || row.category,
  color: row.color,
  fit: row.fit,
  style: row.style,
  formality: row.formality || 'casual',
  layering: row.layering || 'base',
  weather: row.weather || ['all'],
  aesthetic: row.aesthetic || 'minimal',
  occasionTags: row.occasion_tags || [],
  season: row.season || [],
  createdAt: row.created_at
});

export const mapOutfitRow = (row) => ({
  id: row.id,
  _id: row.id,
  userId: row.user_id,
  items: row.items || [],
  itemIds: (row.items || []).map((item) => item.id || item._id).filter(Boolean),
  description: row.description,
  imageUrl: row.image_url,
  personaTag: row.description?.includes('Mayank Approved') ? 'Mayank Approved' : undefined,
  createdAt: row.created_at
});
