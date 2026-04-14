import { errorResponse, jsonResponse } from '@/lib/server/apiResponse';
import { saveSelectedOutfitFlow } from '@/lib/server/outfitService';
import { getUserContextFromRequest } from '@/lib/server/supabaseAdmin';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const body = await request.json();
    const user = await getUserContextFromRequest(request, body.userId, body.email);
    const outfit = await saveSelectedOutfitFlow({
      userId: user.id,
      outfit: body.outfit
    });

    return jsonResponse({
      outfit,
      stored: {
        table: 'outfits',
        fields: ['items', 'description', 'image_url']
      }
    });
  } catch (error) {
    return errorResponse(error, 'Save outfit failed');
  }
}
