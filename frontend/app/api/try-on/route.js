import { errorResponse, jsonResponse } from '@/lib/server/apiResponse';
import { generateImageUrlFromPrompt } from '@/lib/server/fashionAi';
import { uploadToClothingStorage } from '@/lib/server/storage';
import { getUserContextFromRequest } from '@/lib/server/supabaseAdmin';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const form = await request.formData();
    const file = form.get('image');
    const outfitDescription = form.get('outfitDescription')?.toString();

    if (!(file instanceof File) || !outfitDescription) {
      return jsonResponse({ message: 'image and outfitDescription are required.' }, 400);
    }

    const user = await getUserContextFromRequest(request, form.get('userId'), form.get('email'));
    const userImageUrl = await uploadToClothingStorage({ file, folder: `${user.id}/try-on` });
    const prompt = `Take this person's image and dress them in:\n${outfitDescription}\n\nKeep face unchanged, realistic clothing fit. Do not change identity, face shape, hairstyle, or skin tone.`;

    try {
      let imageUrl;

      try {
        imageUrl = await generateImageUrlFromPrompt(prompt, {
          folder: `${user.id}/try-on-results`,
          label: 'try-on',
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                { type: 'image_url', image_url: { url: userImageUrl } }
              ]
            }
          ]
        });
      } catch (multimodalError) {
        console.error(multimodalError);
        imageUrl = await generateImageUrlFromPrompt(
          `${prompt}\n\nUse the uploaded reference photo at this URL as the person reference: ${userImageUrl}`,
          {
            folder: `${user.id}/try-on-results`,
            label: 'try-on-url-fallback'
          }
        );
      }

      return jsonResponse({ imageUrl, sourceImageUrl: userImageUrl });
    } catch (error) {
      console.error(error);
      return jsonResponse({
        imageUrl: userImageUrl,
        sourceImageUrl: userImageUrl,
        fallback: 'Try-on generation failed. Showing uploaded reference image instead.'
      });
    }
  } catch (error) {
    return errorResponse(error, 'Try-on failed');
  }
}
