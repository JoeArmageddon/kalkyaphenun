import { errorResponse, jsonResponse } from '@/lib/server/apiResponse';
import { uploadClothingFlow } from '@/lib/server/clothingService';
import { getUserContextFromRequest } from '@/lib/server/supabaseAdmin';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const form = await request.formData();
    const file = form.get('image');

    if (!(file instanceof File)) {
      return jsonResponse({ message: 'image file is required.' }, 400);
    }

    const user = await getUserContextFromRequest(request, form.get('userId'), form.get('email'));
    const result = await uploadClothingFlow({ userId: user.id, file });

    return jsonResponse({
      item: result.item,
      fallback: result.fallback,
      stored: {
        table: 'clothing_items',
        fields: ['user_id', 'image_url', 'mannequin_url', 'category', 'subcategory', 'color', 'fit', 'style', 'occasion_tags', 'season']
      },
      calls: ['Supabase Storage clothing-images', 'OpenRouter GPT-4o-mini tagging', 'OpenRouter image generation']
    });
  } catch (error) {
    return errorResponse(error, 'Upload clothing failed');
  }
}
