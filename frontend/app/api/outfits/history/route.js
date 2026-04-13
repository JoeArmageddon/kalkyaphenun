import { errorResponse, jsonResponse } from '@/lib/server/apiResponse';
import { outfitRepository } from '@/lib/server/outfitRepository';
import { getUserContextFromRequest } from '@/lib/server/supabaseAdmin';

export const runtime = 'nodejs';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const user = await getUserContextFromRequest(request, searchParams.get('userId'), searchParams.get('email'));
    const outfits = await outfitRepository.listByUser(user.id);

    return jsonResponse({ outfits });
  } catch (error) {
    return errorResponse(error, 'Fetch outfit history failed');
  }
}
