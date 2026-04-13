import { errorResponse, jsonResponse } from '@/lib/server/apiResponse';
import { generateMannequin } from '@/lib/server/clothingService';
import { getUserContextFromRequest } from '@/lib/server/supabaseAdmin';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const body = await request.json();
    const { category, subcategory, color, fit } = body;

    if (!category || !color || !fit) {
      return jsonResponse({ message: 'category, color, and fit are required.' }, 400);
    }

    const user = await getUserContextFromRequest(request, body.userId, body.email);
    const result = await generateMannequin({ userId: user.id, category, subcategory, color, fit });
    return jsonResponse(result);
  } catch (error) {
    return errorResponse(error, 'Generate mannequin failed');
  }
}
