import { randomUUID } from 'node:crypto';

import { env } from '../config/env.js';
import { requireSupabase, supabase } from '../config/supabase.js';

const extensionFor = (mimetype = '') => mimetype.split('/')[1] || 'bin';

export const uploadImageToStorage = async (file, folder = 'wardrobe') => {
  if (!supabase) {
    return {
      publicUrl: `data:${file.mimetype};base64,${file.buffer.toString('base64')}`
    };
  }

  const client = requireSupabase();
  const path = `${folder}/${randomUUID()}.${extensionFor(file.mimetype)}`;
  const result = await client.storage.from(env.supabase.bucket).upload(path, file.buffer, {
    contentType: file.mimetype,
    upsert: false
  });

  if (result.error) {
    throw result.error;
  }

  const publicResult = client.storage.from(env.supabase.bucket).getPublicUrl(path);
  return {
    publicUrl: publicResult.data.publicUrl
  };
};

export const uploadGeneratedImage = async (base64Image, folder = 'generated') => {
  const buffer = Buffer.from(base64Image, 'base64');
  return uploadImageToStorage(
    {
      buffer,
      mimetype: 'image/png'
    },
    folder
  );
};
