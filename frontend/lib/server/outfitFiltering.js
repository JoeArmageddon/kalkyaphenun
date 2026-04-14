const normalize = (value = '') => value.toString().trim().toLowerCase();
const tokens = (value = '') => normalize(value).split(/[^a-z0-9]+/).filter(Boolean);

const loudColors = new Set(['neon green', 'hot pink', 'lime', 'orange', 'bright red', 'electric blue', 'mustard']);
const categoryWeight = { footwear: 4, tops: 3, bottoms: 3, outerwear: 2, accessories: 1 };
const formalityScore = { casual: 1, smart: 2, formal: 3, traditional: 4 };
const essentialCategories = ['tops', 'bottoms', 'footwear'];
const traditionalTokens = ['traditional', 'ethnic', 'festive', 'wedding', 'ceremony', 'haldi', 'mehendi'];

const historyItemCounts = (history = []) => {
  const counts = new Map();

  history.forEach((outfit) => {
    (outfit.itemIds || outfit.items || []).forEach((item) => {
      const id = item.id || item._id || item;
      counts.set(id, (counts.get(id) || 0) + 1);
    });
  });

  return counts;
};

const formalityMatches = (itemFormality = 'casual', targetFormality = 'casual') => {
  const itemScore = formalityScore[normalize(itemFormality)] || 1;
  const targetScore = formalityScore[normalize(targetFormality)] || 1;

  if (targetScore === 4) {
    return itemScore >= 3;
  }

  return Math.abs(itemScore - targetScore) <= 1;
};

const weatherMatches = (item, weatherProfile = [], season = '') => {
  const itemWeather = (item.weather || []).map(normalize);
  const itemSeasons = (item.season || []).map(normalize);
  const targetSeason = normalize(season);

  const weatherOkay =
    itemWeather.length === 0 || itemWeather.includes('all') || weatherProfile.length === 0 || weatherProfile.some((value) => itemWeather.includes(normalize(value)));
  const seasonOkay = !targetSeason || targetSeason === 'all' || itemSeasons.includes('all') || itemSeasons.includes(targetSeason);

  return weatherOkay && seasonOkay;
};

const colorScore = (item, colorPreference = '') => {
  const palette = normalize(colorPreference);

  if (!palette) {
    return 0;
  }

  return tokens(palette).some((token) => normalize(item.color).includes(token)) ? 2 : 0;
};

const aestheticScore = (item, style = '', vibe = '') => {
  const combined = [...tokens(style), ...tokens(vibe)];
  const aesthetic = normalize(item.aesthetic);
  const itemStyle = normalize(item.style);

  return combined.reduce((score, token) => score + (aesthetic.includes(token) || itemStyle.includes(token) ? 1 : 0), 0);
};

const occasionScore = (item, occasion, notes = '') => {
  const haystack = [item.category, item.subcategory, item.style, item.aesthetic, ...(item.occasionTags || [])].flatMap(tokens);
  const occasionTokens = new Set([...tokens(occasion), ...tokens(notes)]);

  return haystack.reduce((score, token) => score + (occasionTokens.has(token) ? 1 : 0), 0);
};

const contextPenalty = (item, occasionConfig = {}) => {
  const targetFormality = normalize(occasionConfig.formality);
  const searchable = [item.subcategory, item.style, item.aesthetic, ...(item.occasionTags || [])].flatMap(tokens);
  const hasTraditionalSignal = searchable.some((token) => traditionalTokens.includes(token));

  if (targetFormality !== 'traditional' && hasTraditionalSignal) {
    return 4;
  }

  return 0;
};

export const buildOutfitSignature = (items) =>
  items
    .map((item) => item.id || item._id)
    .filter(Boolean)
    .sort()
    .join('|');

export const filterWardrobeItems = (
  items,
  { occasion, season, style = '', occasionConfig = {}, history = [], weatherProfile = [], requireOccasionMatch = true } = {}
) => {
  const allowedCategories = new Set((occasionConfig.allowed_categories || []).map(normalize));
  const avoidPhrases = (occasionConfig.avoid || []).map(normalize).filter(Boolean);
  const occasionTokens = new Set([...tokens(occasion), ...tokens(occasionConfig.vibe), ...tokens(occasionConfig.notes)]);
  if (normalize(occasionConfig.formality) === 'traditional') {
    ['traditional', 'ethnic', 'festive', 'wedding', 'ceremony'].forEach((token) => occasionTokens.add(token));
  }
  const usageCounts = historyItemCounts(history);

  const rankItem = (item) => {
    const usagePenalty = usageCounts.get(item.id) || 0;
    const score =
      occasionScore(item, occasion, occasionConfig.notes) +
      aestheticScore(item, style, occasionConfig.vibe) +
      colorScore(item, occasionConfig.color_preference) +
      (categoryWeight[normalize(item.category)] || 0) -
      contextPenalty(item, occasionConfig) -
      usagePenalty * 2;

    return { item, score, usagePenalty };
  };

  const matchesBaseFilters = (item) => {
    const category = normalize(item.category);
    const searchableText = normalize([item.category, item.subcategory, item.color, item.style, item.aesthetic, ...(item.occasionTags || [])].join(' '));
    const categoryAllowed = allowedCategories.size === 0 || allowedCategories.has(category);
    const avoidMatched = avoidPhrases.some((phrase) => searchableText.includes(phrase));

    return (
      categoryAllowed &&
      !avoidMatched &&
      formalityMatches(item.formality, occasionConfig.formality) &&
      weatherMatches(item, weatherProfile, season)
    );
  };

  const filtered = items.filter((item) => {
    if (!matchesBaseFilters(item)) {
      return false;
    }

    if (!requireOccasionMatch) {
      return true;
    }

    const searchable = [item.category, item.subcategory, item.color, item.style, item.aesthetic, ...(item.occasionTags || [])].flatMap(tokens);
    return occasionTokens.size === 0 || searchable.some((token) => occasionTokens.has(token));
  });

  const source = filtered.length > 0 ? filtered : items.filter(matchesBaseFilters);
  const ranked = [...source]
    .map(rankItem)
    .sort((left, right) => right.score - left.score || left.usagePenalty - right.usagePenalty || left.item.subcategory.localeCompare(right.item.subcategory))
    .slice(0, 30);

  const fallbackRanked = [...items]
    .filter(matchesBaseFilters)
    .map(rankItem)
    .sort((left, right) => right.score - left.score || left.usagePenalty - right.usagePenalty || left.item.subcategory.localeCompare(right.item.subcategory));

  const selected = [...ranked];
  const selectedIds = new Set(selected.map((entry) => entry.item.id));

  essentialCategories.forEach((category) => {
    if (selected.some((entry) => normalize(entry.item.category) === category)) {
      return;
    }

    const candidate = fallbackRanked.find((entry) => normalize(entry.item.category) === category && !selectedIds.has(entry.item.id));

    if (!candidate) {
      return;
    }

    if (selected.length < 30) {
      selected.push(candidate);
      selectedIds.add(candidate.item.id);
      return;
    }

    const replacementIndex = [...selected]
      .reverse()
      .findIndex((entry) => !essentialCategories.includes(normalize(entry.item.category)) || selected.filter((value) => normalize(value.item.category) === normalize(entry.item.category)).length > 1);

    if (replacementIndex === -1) {
      return;
    }

    const actualIndex = selected.length - 1 - replacementIndex;
    selectedIds.delete(selected[actualIndex].item.id);
    selected[actualIndex] = candidate;
    selectedIds.add(candidate.item.id);
  });

  return selected.map((entry) => entry.item);
};

const hasColorClash = (items, occasionConfig) => {
  const colors = items.map((item) => normalize(item.color));
  const loudCount = colors.filter((color) => [...loudColors].some((loud) => color.includes(loud))).length;
  const avoidPhrases = (occasionConfig.avoid || []).map(normalize);

  if (loudCount > 1) {
    return true;
  }

  return avoidPhrases.some((phrase) => colors.every((color) => phrase.includes(color)));
};

export const validateOutfitItems = (items, occasionConfig = {}) => {
  const reasons = [];
  const categories = items.map((item) => normalize(item.category));
  const allowedCategories = new Set((occasionConfig.allowed_categories || []).map(normalize));
  const categoryCounts = categories.reduce((accumulator, category) => {
    accumulator[category] = (accumulator[category] || 0) + 1;
    return accumulator;
  }, {});

  if (!categories.includes('footwear')) {
    reasons.push('Missing footwear.');
  }

  if (allowedCategories.size && categories.some((category) => !allowedCategories.has(category))) {
    reasons.push('Wrong category for the selected occasion.');
  }

  if ((categoryCounts.footwear || 0) > 1 || (categoryCounts.bottoms || 0) > 1) {
    reasons.push('Unrealistic combination.');
  }

  if ((categoryCounts.tops || 0) === 0 || (categoryCounts.bottoms || 0) === 0) {
    reasons.push('Unrealistic combination.');
  }

  if ((categoryCounts.outerwear || 0) > 1) {
    reasons.push('Too many outerwear layers.');
  }

  if (hasColorClash(items, occasionConfig)) {
    reasons.push('Color clash detected.');
  }

  return {
    valid: reasons.length === 0,
    reasons
  };
};

export const summarizeItem = (item) =>
  `${item.color} ${item.fit} ${item.subcategory || item.category} (${item.formality || 'casual'}, ${item.aesthetic || 'minimal'})`;
