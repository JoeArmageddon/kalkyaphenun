import { errorResponse, jsonResponse } from '@/lib/server/apiResponse';
import { clothingRepository } from '@/lib/server/clothingRepository';
import { uploadClothingFlow } from '@/lib/server/clothingService';
import { getUserContextFromRequest } from '@/lib/server/supabaseAdmin';

export const runtime = 'nodejs';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const user = await getUserContextFromRequest(request, searchParams.get('userId'), searchParams.get('email'));
    const items = await clothingRepository.listByUser(user.id);

    return jsonResponse({ items });
  } catch (error) {
    return errorResponse(error, 'Fetch wardrobe failed');
  }
}

export async function POST(request) {
  try {
    const form = await request.formData();
    const file = form.get('image');

    if (!(file instanceof File)) {
      return jsonResponse({ message: 'image file is required.' }, 400);
    }

    const user = await getUserContextFromRequest(request, form.get('userId'), form.get('email'));
    const result = await uploadClothingFlow({ userId: user.id, file });

    return jsonResponse({ item: result.item, fallback: result.fallback }, 201);
  } catch (error) {
    return errorResponse(error, 'Upload clothing failed');
  }
}
