import { randomUUID } from 'node:crypto';

import { getSupabaseAdmin } from './supabaseAdmin';
import { storagePathFromPublicUrl } from './storagePaths';

const bucket = 'clothing-images';

const extensionFromFile = (file) => {
  const fallback = 'png';
  const fromName = file.name?.split('.').pop();

  if (fromName && fromName.length <= 5) {
    return fromName;
  }

  return file.type?.split('/')[1] || fallback;
};

const extensionFromContentType = (contentType = 'image/png') => {
  if (contentType.includes('jpeg')) {
    return 'jpg';
  }

  if (contentType.includes('webp')) {
    return 'webp';
  }

  return 'png';
};

export const uploadBufferToClothingStorage = async ({ buffer, contentType = 'image/png', folder, extension }) => {
  const supabase = getSupabaseAdmin();
  const path = `${folder}/${randomUUID()}.${extension || extensionFromContentType(contentType)}`;

  const { error } = await supabase.storage.from(bucket).upload(path, buffer, {
    contentType,
    upsert: false
  });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
};

export const uploadToClothingStorage = async ({ file, folder }) =>
  uploadBufferToClothingStorage({
    buffer: Buffer.from(await file.arrayBuffer()),
    contentType: file.type || 'application/octet-stream',
    extension: extensionFromFile(file),
    folder
  });

export const removePublicUrlsFromClothingStorage = async (urls = []) => {
  const paths = urls.map(storagePathFromPublicUrl).filter(Boolean);

  if (!paths.length) {
    return;
  }

  const { error } = await getSupabaseAdmin().storage.from(bucket).remove(paths);

  if (error) {
    throw error;
  }
};
