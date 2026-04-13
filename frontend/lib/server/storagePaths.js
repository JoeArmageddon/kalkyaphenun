const bucket = 'clothing-images';
const marker = `/storage/v1/object/public/${bucket}/`;

export const storagePathFromPublicUrl = (url) => {
  if (!url || typeof url !== 'string') {
    return null;
  }

  const index = url.indexOf(marker);

  if (index === -1) {
    return null;
  }

  return url.slice(index + marker.length) || null;
};
