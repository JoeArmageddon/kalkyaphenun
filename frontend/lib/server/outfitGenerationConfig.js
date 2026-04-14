const normalize = (value = '') => value.toString().trim().toLowerCase();

const essentialCategories = ['tops', 'bottoms', 'footwear'];
const broadCategories = ['tops', 'bottoms', 'outerwear', 'footwear', 'accessories'];

export const normalizeOccasionConfigForGeneration = (occasionConfig = {}) => {
  const allowedCategories =
    Array.isArray(occasionConfig.allowed_categories) && occasionConfig.allowed_categories.length > 0
      ? [...new Set([...occasionConfig.allowed_categories.map(normalize), ...essentialCategories])]
      : broadCategories;

  return {
    ...occasionConfig,
    allowed_categories: allowedCategories
  };
};

export const buildBroaderOccasionConfig = (occasionConfig = {}) => {
  const normalizedConfig = normalizeOccasionConfigForGeneration(occasionConfig);
  const fallbackNotes = [normalizedConfig.notes, 'Use the best available wardrobe options even if exact occasion tags are sparse.']
    .filter(Boolean)
    .join(' ');

  return {
    ...normalizedConfig,
    allowed_categories: broadCategories,
    notes: fallbackNotes
  };
};
