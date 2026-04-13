import { errorResponse, jsonResponse } from '@/lib/server/apiResponse';
import { outfitRepository } from '@/lib/server/outfitRepository';
import { removePublicUrlsFromClothingStorage } from '@/lib/server/storage';
import { getUserContextFromRequest } from '@/lib/server/supabaseAdmin';

export const runtime = 'nodejs';

export async function GET(request, { params }) {
  try {
    const { searchParams } = new URL(request.url);
    const user = await getUserContextFromRequest(request, searchParams.get('userId'), searchParams.get('email'));
    const { id } = await params;
    const outfit = await outfitRepository.get(id, user.id);

    return jsonResponse({ outfit });
  } catch (error) {
    return errorResponse(error, 'Fetch outfit failed');
  }
}

export async function DELETE(request, { params }) {
  try {
    const { searchParams } = new URL(request.url);
    const user = await getUserContextFromRequest(request, searchParams.get('userId'), searchParams.get('email'));
    const { id } = await params;
    const outfit = await outfitRepository.remove(id, user.id);

    await removePublicUrlsFromClothingStorage([outfit.imageUrl]);

    return jsonResponse({ deleted: true, outfit });
  } catch (error) {
    return errorResponse(error, 'Delete outfit failed');
  }
}
