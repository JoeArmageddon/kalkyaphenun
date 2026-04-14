const normalize = (value = '') => value.toString().trim().toLowerCase();

const tokenize = (value = '') =>
  normalize(value)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

const hasIntersection = (left, right) => left.some((value) => right.includes(value));

export const summarizeOutfitItem = (item) => {
  const color = item.color || 'neutral';
  const fit = item.fit || 'regular';
  const category = item.category || 'item';
  const style = item.style || 'versatile';

  return `${color} ${fit} ${category} with ${style} styling`;
};

export const filterWardrobeForContext = (items, context) => {
  const occasionTokens = tokenize(context.occasion);
  const targetSeason = normalize(context.season || 'all');
  const targetStyle = normalize(context.style);

  return items
    .map((item) => {
      const tags = (item.occasionTags || []).map(normalize);
      const seasons = (item.season || []).map(normalize);
      const style = normalize(item.style);
      const occasionScore = hasIntersection(tags, occasionTokens) ? 3 : 0;
      const seasonScore = seasons.includes(targetSeason) || seasons.includes('all') ? 2 : 0;
      const styleScore = style === targetStyle ? 1 : 0;

      return {
        item,
        score: occasionScore + seasonScore + styleScore,
        occasionScore
      };
    })
    .filter(({ score, occasionScore }) => score > 0 && occasionScore > 0)
    .sort((left, right) => right.score - left.score)
    .map(({ item }) => item);
};

export const applyMayankPersona = (outfits) =>
  outfits.map((outfit) => ({
    ...outfit,
    description: `${outfit.description} Adapted with an athletic, clean, minimal Mayank Yadav finish.`,
    personaTag: 'Mayank Approved'
  }));
