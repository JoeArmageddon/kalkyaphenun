const normalize = (value = '') => value.toString().toLowerCase();

const tokens = (value = '') => normalize(value).split(/[^a-z0-9]+/).filter(Boolean);

const occasionRules = {
  college: ['college', 'campus', 'casual', 'day'],
  date: ['date', 'dinner', 'party', 'evening', 'smart casual'],
  office: ['office', 'formal', 'business', 'work'],
  wedding: ['wedding', 'traditional', 'ethnic', 'festive', 'festival', 'ceremony'],
  haldi: ['wedding', 'traditional', 'ethnic', 'festive', 'festival', 'haldi'],
  mehendi: ['wedding', 'traditional', 'ethnic', 'festive', 'festival', 'mehendi'],
  reception: ['wedding', 'formal', 'traditional', 'ethnic', 'festive', 'party', 'reception'],
  gym: ['gym', 'workout', 'athletic', 'athleisure', 'training']
};

const expandedOccasionTokens = (occasion) => {
  const values = new Set(tokens(occasion));

  [...values].forEach((token) => {
    (occasionRules[token] || []).flatMap(tokens).forEach((ruleToken) => values.add(ruleToken));
  });

  if (normalize(occasion).includes('wedding')) {
    occasionRules.wedding.forEach((rule) => tokens(rule).forEach((ruleToken) => values.add(ruleToken)));
  }

  return values;
};

export const filterWardrobeItems = (items, { occasion, season }) => {
  const occasionTokens = expandedOccasionTokens(occasion);
  const seasonValue = normalize(season || '');

  const filtered = items.filter((item) => {
    const tags = (item.occasionTags || []).map(normalize);
    const seasons = (item.season || []).map(normalize);
    const itemTokens = [item.category, item.subcategory, item.style, ...tags].flatMap(tokens);
    const occasionMatches = itemTokens.some((tag) => occasionTokens.has(tag));
    const seasonMatches = !seasonValue || seasonValue === 'all' || seasons.includes(seasonValue) || seasons.includes('all');

    return occasionMatches && seasonMatches;
  });

  return filtered.length > 0 ? filtered : items.slice(0, 30);
};

export const summarizeItem = (item) => `${item.color} ${item.fit} ${item.subcategory || item.category} with ${item.style} styling`;
