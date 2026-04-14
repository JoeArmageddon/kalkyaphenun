import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const resolveOccasionsPath = () => {
  const candidates = [
    path.join(process.cwd(), 'config', 'occasions.json'),
    path.resolve(process.cwd(), '..', 'config', 'occasions.json')
  ];

  return candidates.find((candidate) => existsSync(candidate)) || candidates[0];
};

let cachedOccasions;

const normalize = (value = '') => value.toString().trim().toLowerCase().replace(/\s+/g, ' ');
const toTokens = (value = '') => normalize(value).split(/[^a-z0-9]+/).filter(Boolean);

const seasonWeatherMap = {
  summer: ['warm', 'hot'],
  winter: ['cool', 'cold'],
  monsoon: ['rain', 'humid'],
  rainy: ['rain', 'humid'],
  rain: ['rain', 'humid'],
  autumn: ['mild'],
  spring: ['mild']
};

const fallbackOccasion = (occasion) => {
  const tokens = new Set(toTokens(occasion));
  const traditional = ['wedding', 'haldi', 'mehendi', 'reception', 'festive', 'diwali', 'pooja', 'eid'].some((token) => tokens.has(token));
  const formal = ['interview', 'meeting', 'office', 'conference', 'presentation'].some((token) => tokens.has(token));

  return {
    occasion: normalize(occasion),
    vibe: traditional ? 'elevated and celebratory' : formal ? 'sharp and intentional' : 'comfortable and polished',
    formality: traditional ? 'traditional' : formal ? 'formal' : 'casual',
    allowed_categories: ['tops', 'bottoms', 'outerwear', 'footwear', 'accessories'],
    avoid: traditional ? ['gym wear'] : ['slippers'],
    color_preference: traditional ? 'rich festive tones with controlled contrast' : 'balanced neutrals with one accent',
    notes: traditional ? 'Use Indian context and realistic ceremony styling.' : 'Keep the outfit realistic and wearable.'
  };
};

export const loadOccasionConfigs = () => {
  if (!cachedOccasions) {
    cachedOccasions = JSON.parse(readFileSync(resolveOccasionsPath(), 'utf8'));
  }

  return cachedOccasions;
};

export const getOccasionConfig = (occasion) => {
  const normalized = normalize(occasion);
  const configs = loadOccasionConfigs();
  const exact = configs.find((item) => normalize(item.occasion) === normalized);

  if (exact) {
    return exact;
  }

  const targetTokens = new Set(toTokens(occasion));
  let best = null;
  let bestScore = 0;

  configs.forEach((item) => {
    const itemTokens = toTokens(item.occasion);
    const score = itemTokens.reduce((total, token) => total + (targetTokens.has(token) ? 1 : 0), 0);

    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  });

  return bestScore > 0 ? best : fallbackOccasion(occasion);
};

export const inferWeatherProfile = ({ occasion = '', season = '' }) => {
  const values = new Set();
  const seasonKey = normalize(season);
  const occasionTokens = toTokens(occasion);

  (seasonWeatherMap[seasonKey] || []).forEach((value) => values.add(value));
  occasionTokens.forEach((token) => {
    (seasonWeatherMap[token] || []).forEach((value) => values.add(value));
  });

  if (!values.size) {
    values.add('all');
    values.add('mild');
  }

  return [...values];
};
