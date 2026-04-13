import { getSupabaseAdmin } from './supabaseAdmin';
import { mapOutfitRow } from './mappers';

const table = 'outfits';

const throwIfError = ({ error }) => {
  if (error) {
    throw error;
  }
};

export const outfitRepository = {
  async listByUser(userId, limit = 30) {
    const result = await getSupabaseAdmin()
      .from(table)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    throwIfError(result);
    return result.data.map(mapOutfitRow);
  },

  async create(outfit) {
    const result = await getSupabaseAdmin()
      .from(table)
      .insert({
        user_id: outfit.userId,
        items: outfit.items,
        description: outfit.description,
        image_url: outfit.imageUrl
      })
      .select('*')
      .single();

    throwIfError(result);
    return mapOutfitRow(result.data);
  },

  async get(id, userId) {
    const result = await getSupabaseAdmin().from(table).select('*').eq('id', id).eq('user_id', userId).single();
    throwIfError(result);
    return mapOutfitRow(result.data);
  },

  async remove(id, userId) {
    const result = await getSupabaseAdmin().from(table).delete().eq('id', id).eq('user_id', userId).select('*').single();
    throwIfError(result);
    return mapOutfitRow(result.data);
  }
};
