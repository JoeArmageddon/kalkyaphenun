import { requireSupabase } from '../config/supabase.js';
import { mapOutfitRow } from './supabaseMappers.js';

const table = 'outfits';

const throwOnError = ({ error }) => {
  if (error) {
    if (error.code === 'PGRST116') {
      error.statusCode = 404;
    }

    throw error;
  }
};

export const outfitRepository = {
  async create(outfit) {
    const supabase = requireSupabase();
    const result = await supabase
      .from(table)
      .insert({
        item_ids: outfit.itemIds,
        description: outfit.description,
        context: outfit.context,
        persona_tag: outfit.personaTag,
        image_url: outfit.imageUrl
      })
      .select('*')
      .single();
    throwOnError(result);
    return mapOutfitRow(result.data);
  },

  async listHistory() {
    const supabase = requireSupabase();
    const result = await supabase.from(table).select('*').order('created_at', { ascending: false }).limit(20);
    throwOnError(result);
    return result.data.map(mapOutfitRow);
  },

  async get(id) {
    const supabase = requireSupabase();
    const result = await supabase.from(table).select('*').eq('id', id).single();
    throwOnError(result);
    return mapOutfitRow(result.data);
  },

  async setFavorite(id, isFavorite) {
    const supabase = requireSupabase();
    const result = await supabase
      .from(table)
      .update({ is_favorite: isFavorite })
      .eq('id', id)
      .select('*')
      .single();
    throwOnError(result);
    return mapOutfitRow(result.data);
  }
};
