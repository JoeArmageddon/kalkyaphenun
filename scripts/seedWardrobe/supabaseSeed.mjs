import { createClient } from '@supabase/supabase-js';

const BUCKET = process.env.SUPABASE_BUCKET || 'clothing-images';

const requireEnv = (name) => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required`);
  }

  return value;
};

export const getSupabase = () =>
  createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });

export const uploadToSupabase = async ({ supabase, buffer, path, contentType }) => {
  const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, {
    contentType,
    upsert: false
  });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
};

export const insertItem = async ({ supabase, userId, item, productImageUrl, mannequinImageUrl }) => {
  const { data, error } = await supabase
    .from('clothing_items')
    .insert({
      user_id: userId,
      image_url: productImageUrl,
      mannequin_url: mannequinImageUrl,
      category: item.category,
      subcategory: item.subcategory,
      color: item.color,
      fit: item.fit,
      style: item.style,
      formality: item.formality,
      layering: item.layering,
      weather: item.weather,
      aesthetic: item.aesthetic,
      occasion_tags: item.occasion_tags,
      season: item.season
    })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return data;
};

export const clearWardrobeForUser = async ({ supabase, userId }) => {
  const { error } = await supabase.from('clothing_items').delete().eq('user_id', userId);

  if (error) {
    throw error;
  }
};

export const ensureDemoUser = async ({ supabase, userId, email }) => {
  const { error } = await supabase.from('users').upsert(
    {
      id: userId,
      email
    },
    {
      onConflict: 'id'
    }
  );

  if (error) {
    throw error;
  }
};
