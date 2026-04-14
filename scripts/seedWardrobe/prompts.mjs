export const wardrobeDatasetPrompt = `Generate a structured wardrobe dataset for a modern Indian male.

Total items: 150

Categories must include:

TOPS:
- t-shirts, oversized t-shirts, polos, zipper polos
- linen shirts, flannel shirts, casual shirts, formal shirts
- statement shirts, party shirts
- kurtas, designer kurtas

BOTTOMS:
- jeans, chinos, corduroy pants
- cargo pants, tailored trousers, formal trousers
- joggers, pyjama/churidar
- pyjama/churidar

OUTERWEAR:
- jackets, hoodies, pullovers, blazer, trench coat, overcoat
- leather jacket, varsity jacket

FOOTWEAR:
- sneakers, loafers, formal shoes, boots, ethnic footwear

ACCESSORIES:
- watch, sunglasses, rings, chains

Return JSON array:
{
  "name": "",
  "category": "",
  "subcategory": "",
  "color": "",
  "fit": "",
  "style": "",
  "formality": "",
  "layering": "",
  "weather": [],
  "aesthetic": "",
  "occasion_tags": [],
  "season": []
}

Rules:
- No duplicates
- Ensure color balance (neutrals, earth tones, darks, controlled accents)
- Ensure compatibility across items
- Include Indian traditional wear
- Include modern + Indian mix
- Make the wardrobe realistically wearable and highly combinable
- occasion_tags must include useful app-facing tags where relevant from this set:
  college, errands, coffee, brunch, date, party, office, interview, wedding, haldi, mehendi, reception, festive, gym, airport, lazy day, long drive, ethnic, casual, formal, party, traditional
- Ensure the wardrobe can cover 120+ occasions with strong footwear and layering coverage

RETURN ONLY JSON`;

export const occasionBatchPrompt = ({ category, count }) => `Generate ${count} structured fashion occasions for a men's personal styling system.

Category family: ${category}

Allowed high-level groups:
- daily (college, errands, coffee)
- social (date, party, brunch)
- formal (meetings, interviews)
- fitness (gym, sports)
- indian events (haldi, mehendi, reception, festive)
- seasonal (summer, winter, rain)
- edge cases (airport, lazy day, long drive)

Return a JSON array only. Each item must match:
{
  "occasion": "",
  "vibe": "",
  "formality": "casual | smart | formal | traditional",
  "allowed_categories": [],
  "avoid": [],
  "color_preference": "",
  "notes": ""
}

Rules:
- Make each occasion specific and realistically different
- Keep names concise and user-facing
- allowed_categories must use only: tops, bottoms, outerwear, footwear, accessories
- avoid should be practical styling mistakes or category exclusions
- Cover Indian, modern, seasonal, and edge-case situations
- No duplicates

Return only JSON.`;

export const createProductPrompt = (item) =>
  `A clean product image of a men's ${item.color} ${item.fit} ${item.subcategory}, minimal background, studio lighting, no humans`;

export const createMannequinPrompt = (item) =>
  `A white mannequin wearing a men's ${item.color} ${item.fit} ${item.subcategory}, full body, studio lighting, minimal background, no humans`;
