import { errorResponse, jsonResponse } from '@/lib/server/apiResponse';
import { clothingRepository } from '@/lib/server/clothingRepository';
import { removePublicUrlsFromClothingStorage } from '@/lib/server/storage';
import { getUserContextFromRequest } from '@/lib/server/supabaseAdmin';

export const runtime = 'nodejs';

export async function GET(request, { params }) {
  try {
    const { searchParams } = new URL(request.url);
    const user = await getUserContextFromRequest(request, searchParams.get('userId'), searchParams.get('email'));
    const { id } = await params;
    const item = await clothingRepository.get(id, user.id);

    return jsonResponse({ item });
  } catch (error) {
    return errorResponse(error, 'Fetch wardrobe item failed');
  }
}

export async function PATCH(request, { params }) {
  try {
    const body = await request.json();
    const user = await getUserContextFromRequest(request, body.userId, body.email);
    const { id } = await params;
    const item = await clothingRepository.update(id, user.id, {
      category: body.category,
      subcategory: body.subcategory,
      color: body.color,
      fit: body.fit,
      style: body.style,
      occasionTags: body.occasionTags,
      season: body.season
    });

    return jsonResponse({ item });
  } catch (error) {
    return errorResponse(error, 'Update wardrobe item failed');
  }
}

export async function DELETE(request, { params }) {
  try {
    const { searchParams } = new URL(request.url);
    const user = await getUserContextFromRequest(request, searchParams.get('userId'), searchParams.get('email'));
    const { id } = await params;
    const item = await clothingRepository.remove(id, user.id);

    await removePublicUrlsFromClothingStorage([item.imageUrl, item.mannequinUrl]);

    return jsonResponse({ deleted: true, item });
  } catch (error) {
    return errorResponse(error, 'Delete wardrobe item failed');
  }
}
