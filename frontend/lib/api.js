const OUTFITS_KEY = 'kal-kya-pehnun-latest-outfits';
const LOOKS_TOAST_KEY = 'kal-kya-pehnun-looks-toast';

export const saveLatestOutfits = (outfits) => {
  window.localStorage.setItem(OUTFITS_KEY, JSON.stringify(outfits));
};

export const getLatestOutfits = () => {
  if (typeof window === 'undefined') {
    return [];
  }

  const value = window.localStorage.getItem(OUTFITS_KEY);
  return value ? JSON.parse(value) : [];
};

export const removeLatestOutfit = (outfitId) => {
  if (typeof window === 'undefined') {
    return [];
  }

  const next = getLatestOutfits().filter((outfit) => (outfit.id || outfit._id) !== outfitId);
  saveLatestOutfits(next);
  return next;
};

export const queueLooksToast = (message) => {
  if (typeof window === 'undefined') {
    return;
  }

  window.sessionStorage.setItem(LOOKS_TOAST_KEY, message);
};

export const consumeLooksToast = () => {
  if (typeof window === 'undefined') {
    return '';
  }

  const message = window.sessionStorage.getItem(LOOKS_TOAST_KEY) || '';

  if (message) {
    window.sessionStorage.removeItem(LOOKS_TOAST_KEY);
  }

  return message;
};

const request = async (path, options = {}) => {
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...options.headers
  };

  const response = await fetch(path, {
    ...options,
    headers
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message || 'Request failed');
  }

  return payload;
};

export const api = {
  listWardrobe: () => request('/api/wardrobe'),
  uploadClothing: (file) => {
    const form = new FormData();
    form.append('image', file);

    return request('/api/upload-clothing', {
      method: 'POST',
      body: form
    });
  },
  getItem: (id) => request(`/api/wardrobe/${id}`),
  deleteItem: (id) =>
    request(`/api/wardrobe/${id}`, {
      method: 'DELETE'
    }),
  updateItem: (id, body) =>
    request(`/api/wardrobe/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body)
    }),
  generateOutfit: (body) =>
    request('/api/generate-outfit', {
      method: 'POST',
      body: JSON.stringify(body)
    }),
  saveOutfit: (outfit) =>
    request('/api/outfits', {
      method: 'POST',
      body: JSON.stringify({ outfit })
    }),
  outfitHistory: () => request('/api/outfits/history'),
  getOutfit: (id) => request(`/api/outfits/${id}`),
  deleteOutfit: (id) =>
    request(`/api/outfits/${id}`, {
      method: 'DELETE'
    }),
  transcribeVoice: (blob, filename = 'voice.webm') => {
    const form = new FormData();
    form.append('audio', blob, filename);

    return request('/api/voice-to-text', {
      method: 'POST',
      body: form
    });
  },
  tryOn: ({ file, outfitDescription }) => {
    const form = new FormData();
    form.append('image', file);
    form.append('outfitDescription', outfitDescription);

    return request('/api/try-on', {
      method: 'POST',
      body: form
    });
  }
};
