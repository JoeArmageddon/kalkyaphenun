# Kal Kya Pehnun?

Mobile-first AI wardrobe assistant built with Next.js App Router API routes, Supabase, and OpenRouter.

The active backend is inside `frontend/app/api`. The old Express service is not used by `npm run dev`.

## Environment

Create `frontend/.env`:

```bash
SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENROUTER_API_KEY=
DEMO_USER_ID=00000000-0000-4000-8000-000000000001
DEMO_USER_EMAIL=demo@kal-kya-pehnun.local
```

## Supabase Setup

Run:

`frontend/supabase/schema.sql`

Create a public Supabase Storage bucket:

`clothing-images`

Tables:
- `users`: `id`, `email`
- `clothing_items`: `id`, `user_id`, `image_url`, `mannequin_url`, `category`, `subcategory`, `color`, `fit`, `style`, `occasion_tags`, `season`, `created_at`
- `outfits`: `id`, `user_id`, `items`, `description`, `image_url`, `created_at`

## API Flow

`POST /api/upload-clothing`
- Called from Wardrobe when an image is uploaded.
- Sends: `multipart/form-data` with `image`, optional `userId`, optional `email`.
- Calls: Supabase Storage, OpenRouter GPT-4o-mini tagging, OpenRouter mannequin image generation.
- Stores: one `clothing_items` row.
- Returns: `{ item, fallback?, stored, calls }`.

`POST /api/generate-mannequin`
- Called by upload flow or directly for regeneration.
- Sends: `{ category, subcategory?, color, fit, userId?, email? }`.
- Calls: OpenRouter image-capable model through reusable chat completion helper.
- Stores: generated white-mannequin image in Supabase Storage.
- Returns: `{ mannequinUrl, fallback? }`.

`POST /api/generate-outfit`
- Called from Home when the stylist form is submitted.
- Sends: `{ userId?, email?, occasion, timeOfDay, style, season? }`.
- Calls: Supabase `clothing_items`, OpenRouter outfit planning, OpenRouter Mayank Yadav persona rewrite, OpenRouter outfit image generation.
- Stores: generated rows in `outfits`.
- Returns: `{ outfits, relevantItemCount, stored, calls }`.

`POST /api/generate-outfit-image`
- Called by outfit generation or directly for a selected outfit.
- Sends: `{ items: clothingItem[], userId?, email? }`.
- Calls: OpenRouter image-capable model.
- Stores: generated white-mannequin outfit image in Supabase Storage.
- Returns: `{ imageUrl, fallback? }`.

`POST /api/voice-to-text`
- Called by the Home voice button.
- Sends: `multipart/form-data` with `audio`.
- Calls: OpenRouter chat completions with base64 `input_audio` on `OPENROUTER_AUDIO_MODEL` or `openai/gpt-audio-mini`.
- Stores: nothing.
- Returns: `{ text }`.

`POST /api/try-on`
- Called from Results when a user photo is uploaded.
- Sends: `multipart/form-data` with `image`, `outfitDescription`, optional `userId`, optional `email`.
- Calls: Supabase Storage for the user image, OpenRouter image-capable model for try-on generation.
- Stores: uploaded reference image and generated try-on result in Supabase Storage.
- Returns: `{ imageUrl, sourceImageUrl, fallback? }`.

Compatibility routes used by the current UI:
- `GET /api/wardrobe`
- `POST /api/wardrobe`
- `GET /api/wardrobe/:id`
- `PATCH /api/wardrobe/:id`
- `GET /api/outfits/history`
- `GET /api/outfits/:id`
- `POST /api/outfits/generate`
- `POST /api/voice/transcribe`

## Frontend Flow

- `/`: mobile-first AI stylist form with text, voice, occasion, time, and style controls.
- `/wardrobe`: masonry wardrobe, upload flow, AI tagging, and generated mannequin status.
- `/outfit-results`: latest generated looks and outfit history.
- `/final-look/[id]`: final look page with full mannequin preview, piece list, and try-on upload.
- `/item/[id]`: edit garment category, subcategory, tags, style, and season.

## Auth Behavior

API routes support Supabase Auth if the frontend sends:

`Authorization: Bearer <supabase_access_token>`

For local personal-app use, routes fall back to a fixed personal user row:

`personal@kal-kya-pehnun.local`

## OpenRouter Helper

Reusable helper:

`frontend/lib/server/openRouter.js`

Function:

`callOpenRouter(model, messages)`

Endpoint:

`https://openrouter.ai/api/v1/chat/completions`

JSON parsing is retried once with a strict JSON-only prompt. Image generation uses OpenRouter chat completions with `modalities: ["image", "text"]`, then uploads the returned image asset to Supabase Storage so database rows store durable public URLs.

## Run

```bash
npm install
npm run dev
```

Frontend and API:

`http://localhost:3000`

## Seed Demo Wardrobe

The seed script generates 40 modern Indian male wardrobe items, creates product-only images, creates white-mannequin images, uploads both to Supabase Storage, and inserts rows into `clothing_items`.

```bash
npm run seed:wardrobe
```

Script:

`scripts/seedWardrobe.mjs`

Required root env vars:

```bash
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
OPENROUTER_API_KEY=
DEMO_USER_ID=00000000-0000-4000-8000-000000000001
DEMO_USER_EMAIL=demo@kal-kya-pehnun.local
```

The default `DEMO_USER_ID` is a valid UUID because `clothing_items.user_id` is a UUID column.

## Verify

```bash
npm run lint --workspace frontend
npm run build --workspace frontend
npm test
```

## Deploy

The repository includes `vercel.json` for Vercel from the repo root.

Both the repo-root `vercel.json` and `frontend/vercel.json` use `npm run build` instead of `npm run build --workspace frontend` so deployment works whether the Vercel project root is the repository root or the `frontend` directory.

Set these Vercel environment variables:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENROUTER_API_KEY=
```

Optional model overrides:

```bash
OPENROUTER_TEXT_MODEL=openai/gpt-4o-mini
OPENROUTER_IMAGE_MODEL=google/gemini-2.5-flash-image
OPENROUTER_AUDIO_MODEL=openai/gpt-audio-mini
```
