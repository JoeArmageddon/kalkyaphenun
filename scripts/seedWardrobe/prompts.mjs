export const wardrobeDatasetPrompt = `Generate a structured wardrobe dataset for a modern Indian male.

Total items: 40

Categories must include:

TOPS:
- t-shirts, oversized t-shirts, polos, zipper polos
- casual shirts, formal shirts
- statement shirts, party shirts
- kurtas (traditional)

BOTTOMS:
- jeans, chinos, corduroy pants
- formal trousers
- joggers
- pyjama/churidar

OUTERWEAR:
- jackets, hoodies, pullovers, blazer

FOOTWEAR:
- sneakers, loafers, formal shoes, ethnic footwear

ACCESSORIES:
- watch, sunglasses

Return JSON array:
{
  "name": "",
  "category": "",
  "subcategory": "",
  "color": "",
  "fit": "",
  "style": "",
  "occasion_tags": [],
  "season": []
}

Rules:
- Ensure color balance (neutral + few bold)
- Ensure compatibility across items
- Include Indian traditional wear
- occasion_tags must include useful app-facing tags where relevant from this set:
  college, date, office, wedding, haldi, mehendi, reception, gym, ethnic, casual, formal, party, traditional
- Ensure every app-facing occasion has coverage across the 40-item wardrobe

RETURN ONLY JSON`;

export const createProductPrompt = (item) =>
  `A clean product image of a men's ${item.color} ${item.fit} ${item.subcategory}, front view, minimal neutral background, soft studio lighting, premium fashion catalog style, no humans`;

export const createMannequinPrompt = (item) =>
  `A white mannequin wearing a men's ${item.color} ${item.fit} ${item.subcategory}, full body, studio lighting, minimal clean background, premium fashion catalog style, no humans`;
