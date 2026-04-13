import { errorResponse, jsonResponse } from '@/lib/server/apiResponse';
import { generateOutfitFlow } from '@/lib/server/outfitService';
import { getUserContextFromRequest } from '@/lib/server/supabaseAdmin';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const body = await request.json();
    const { occasion, timeOfDay, style, season } = body;

    if (!occasion || !timeOfDay || !style) {
      return jsonResponse({ message: 'occasion, timeOfDay, and style are required.' }, 400);
    }

    const user = await getUserContextFromRequest(request, body.userId, body.email);
    const result = await generateOutfitFlow({
      userId: user.id,
      occasion,
      timeOfDay,
      style,
      season
    });

    return jsonResponse({
      ...result,
      stored: {
        table: 'outfits',
        fields: ['user_id', 'items', 'description', 'image_url']
      },
      calls: ['Supabase clothing_items query', 'OpenRouter GPT-4o-mini outfit plan', 'OpenRouter Mayank persona rewrite', 'OpenRouter image generation']
    });
  } catch (error) {
    return errorResponse(error, 'Generate outfit failed');
  }
}
