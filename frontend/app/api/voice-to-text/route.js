import { errorResponse, jsonResponse } from '@/lib/server/apiResponse';
import { transcribeWithOpenRouter } from '@/lib/server/openRouter';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const form = await request.formData();
    const file = form.get('audio');

    if (!(file instanceof File)) {
      return jsonResponse({ message: 'audio file is required.' }, 400);
    }

    const text = await transcribeWithOpenRouter(file);
    return jsonResponse({ text });
  } catch (error) {
    return errorResponse(error, 'Voice transcription failed');
  }
}
