const requiredItemFields = [
  'name',
  'category',
  'subcategory',
  'color',
  'fit',
  'style',
  'occasion_tags',
  'season'
];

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

export const normalizeWardrobeDataset = (items) => {
  if (!Array.isArray(items)) {
    throw new Error('Wardrobe dataset must be a JSON array');
  }

  return items.map((item, index) => {
    requiredItemFields.forEach((field) => {
      if (item[field] === undefined || item[field] === null || item[field] === '') {
        throw new Error(`Wardrobe item ${index + 1} is missing required field "${field}"`);
      }
    });

    return {
      name: item.name.toString().trim(),
      category: item.category.toString().trim().toLowerCase(),
      subcategory: item.subcategory.toString().trim().toLowerCase(),
      color: item.color.toString().trim().toLowerCase(),
      fit: item.fit.toString().trim().toLowerCase(),
      style: item.style.toString().trim().toLowerCase(),
      occasion_tags: normalizeList(item.occasion_tags, 'occasion_tags', index),
      season: normalizeList(item.season, 'season', index)
    };
  });
};
