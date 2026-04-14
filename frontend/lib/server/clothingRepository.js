import { getSupabaseAdmin } from './supabaseAdmin';
import { mapClothingRow } from './mappers';
import { invalidateWardrobeCache } from './wardrobeCache';

const table = 'clothing_items';

const throwIfError = ({ error }) => {
  if (error) {
    throw error;
  }
};

export const clothingRepository = {
  async listByUser(userId, limit = 200) {
    const result = await getSupabaseAdmin()
      .from(table)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    throwIfError(result);
    return result.data.map(mapClothingRow);
  },

  async create(item) {
    const result = await getSupabaseAdmin()
      .from(table)
      .insert({
        user_id: item.userId,
        image_url: item.imageUrl,
        mannequin_url: item.mannequinUrl,
        category: item.category,
        subcategory: item.subcategory || item.category,
        color: item.color,
        fit: item.fit,
        style: item.style,
        formality: item.formality || 'casual',
        layering: item.layering || 'base',
        weather: item.weather || ['all'],
        aesthetic: item.aesthetic || 'minimal',
        occasion_tags: item.occasionTags,
        season: item.season
      })
      .select('*')
      .single();

    throwIfError(result);
    invalidateWardrobeCache(item.userId);
    return mapClothingRow(result.data);
  },

  async get(id, userId) {
    const result = await getSupabaseAdmin().from(table).select('*').eq('id', id).eq('user_id', userId).single();
    throwIfError(result);
    return mapClothingRow(result.data);
  },

  async update(id, userId, updates) {
    const result = await getSupabaseAdmin()
      .from(table)
      .update({
        ...(updates.category !== undefined ? { category: updates.category } : {}),
        ...(updates.subcategory !== undefined ? { subcategory: updates.subcategory } : {}),
        ...(updates.color !== undefined ? { color: updates.color } : {}),
        ...(updates.fit !== undefined ? { fit: updates.fit } : {}),
        ...(updates.style !== undefined ? { style: updates.style } : {}),
        ...(updates.formality !== undefined ? { formality: updates.formality } : {}),
        ...(updates.layering !== undefined ? { layering: updates.layering } : {}),
        ...(updates.weather !== undefined ? { weather: updates.weather } : {}),
        ...(updates.aesthetic !== undefined ? { aesthetic: updates.aesthetic } : {}),
        ...(updates.occasionTags !== undefined ? { occasion_tags: updates.occasionTags } : {}),
        ...(updates.season !== undefined ? { season: updates.season } : {}),
        ...(updates.mannequinUrl !== undefined ? { mannequin_url: updates.mannequinUrl } : {})
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();

    throwIfError(result);
    invalidateWardrobeCache(userId);
    return mapClothingRow(result.data);
  },

  async remove(id, userId) {
    const result = await getSupabaseAdmin().from(table).delete().eq('id', id).eq('user_id', userId).select('*').single();
    throwIfError(result);
    invalidateWardrobeCache(userId);
    return mapClothingRow(result.data);
  }
};
