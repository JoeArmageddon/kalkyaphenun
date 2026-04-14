const requiredItemFields = [
  'name',
  'category',
  'subcategory',
  'color',
  'fit',
  'style',
  'formality',
  'layering',
  'weather',
  'aesthetic',
  'occasion_tags',
  'season'
];

const requiredOccasionFields = ['occasion', 'vibe', 'formality', 'allowed_categories', 'avoid', 'color_preference', 'notes'];

export const parseJsonPayload = (content) => {
  const trimmed = content.trim();
  const withoutFence = trimmed.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '');
  const start = withoutFence.search(/[\[{]/);
  const end = Math.max(withoutFence.lastIndexOf(']'), withoutFence.lastIndexOf('}'));

  if (start < 0 || end < start) {
    throw new Error('OpenRouter response did not contain JSON');
  }

  return JSON.parse(withoutFence.slice(start, end + 1));
};

const normalizeList = (value, field, index) => {
  if (!Array.isArray(value)) {
    throw new Error(`Wardrobe item ${index + 1} field "${field}" must be an array`);
  }

  return value.map((item) => item.toString().trim().toLowerCase()).filter(Boolean);
};

const normalizeText = (value) => value.toString().trim().toLowerCase().replace(/\s+/g, ' ');

export const normalizeOccasionDataset = (items) => {
  if (!Array.isArray(items)) {
    throw new Error('Occasion dataset must be a JSON array');
  }

  const unique = new Map();

  items.forEach((item, index) => {
    requiredOccasionFields.forEach((field) => {
      if (item[field] === undefined || item[field] === null || item[field] === '') {
        throw new Error(`Occasion ${index + 1} is missing required field "${field}"`);
      }
    });

    const normalized = {
      occasion: normalizeText(item.occasion),
      vibe: item.vibe.toString().trim(),
      formality: normalizeText(item.formality),
      allowed_categories: normalizeList(item.allowed_categories, 'allowed_categories', index),
      avoid: normalizeList(item.avoid, 'avoid', index),
      color_preference: item.color_preference.toString().trim(),
      notes: item.notes.toString().trim()
    };

    if (!unique.has(normalized.occasion)) {
      unique.set(normalized.occasion, normalized);
    }
  });

  return [...unique.values()];
};

export const normalizeWardrobeDataset = (items) => {
  if (!Array.isArray(items)) {
    throw new Error('Wardrobe dataset must be a JSON array');
  }

  const unique = new Map();

  items.forEach((item, index) => {
    requiredItemFields.forEach((field) => {
      if (item[field] === undefined || item[field] === null || item[field] === '') {
        throw new Error(`Wardrobe item ${index + 1} is missing required field "${field}"`);
      }
    });

    const normalized = {
      name: item.name.toString().trim(),
      category: normalizeText(item.category),
      subcategory: normalizeText(item.subcategory),
      color: normalizeText(item.color),
      fit: normalizeText(item.fit),
      style: normalizeText(item.style),
      formality: normalizeText(item.formality),
      layering: normalizeText(item.layering),
      weather: normalizeList(item.weather, 'weather', index),
      aesthetic: normalizeText(item.aesthetic),
      occasion_tags: normalizeList(item.occasion_tags, 'occasion_tags', index),
      season: normalizeList(item.season, 'season', index)
    };

    const key = `${normalized.name.toLowerCase()}|${normalized.category}|${normalized.subcategory}|${normalized.color}`;
    unique.set(key, normalized);
  });

  return [...unique.values()];
};
