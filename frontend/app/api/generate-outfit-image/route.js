import { errorResponse, jsonResponse } from '@/lib/server/apiResponse';
import { generateOutfitImage } from '@/lib/server/outfitService';
import { getUserContextFromRequest } from '@/lib/server/supabaseAdmin';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const body = await request.json();
    const { items } = body;

    if (!Array.isArray(items) || items.length === 0) {
      return jsonResponse({ message: 'items array is required.' }, 400);
    }

    const user = await getUserContextFromRequest(request, body.userId, body.email);
    const result = await generateOutfitImage(items, user.id);
    return jsonResponse(result);
  } catch (error) {
    return errorResponse(error, 'Generate outfit image failed');
  }
}
