import { requireSupabase } from '../config/supabase.js';
import { mapClothingRow, toClothingRow, toClothingUpdateRow } from './supabaseMappers.js';

const table = 'clothing_items';

const throwOnError = ({ error }) => {
  if (error) {
    if (error.code === 'PGRST116') {
      error.statusCode = 404;
    }

    throw error;
  }
};

export const clothingRepository = {
  async list() {
    const supabase = requireSupabase();
    const result = await supabase.from(table).select('*').order('created_at', { ascending: false });
    throwOnError(result);
    return result.data.map(mapClothingRow);
  },

  async create(item) {
    const supabase = requireSupabase();
    const result = await supabase.from(table).insert(toClothingRow(item)).select('*').single();
    throwOnError(result);
    return mapClothingRow(result.data);
  },

  async get(id) {
    const supabase = requireSupabase();
    const result = await supabase.from(table).select('*').eq('id', id).single();
    throwOnError(result);
    return mapClothingRow(result.data);
  },

  async update(id, updates) {
    const supabase = requireSupabase();
    const result = await supabase
      .from(table)
      .update(toClothingUpdateRow(updates))
      .eq('id', id)
      .select('*')
      .single();
    throwOnError(result);
    return mapClothingRow(result.data);
  }
};
