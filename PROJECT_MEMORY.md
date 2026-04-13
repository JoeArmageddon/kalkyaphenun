# Project Memory: Kal Kya Pehnun?

## Current Architecture

- Frontend: Next.js App Router in `frontend/app`.
- Active backend/API: Next.js API routes in `frontend/app/api`.
- Database: Supabase Postgres.
- Storage: Supabase Storage bucket `clothing-images`.
- AI: OpenRouter.
- UI direction: mobile-first dark atelier inspired by `stitch_ai_fashion_app_ui.zip`.

## Environment

Required in `frontend/.env`:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENROUTER_API_KEY=
DEMO_USER_ID=00000000-0000-4000-8000-000000000001
DEMO_USER_EMAIL=demo@kal-kya-pehnun.local
```

## Supabase Schema

Canonical schema lives at:

`frontend/supabase/schema.sql`

Tables:
- `users`
- `clothing_items`
- `outfits`

Storage bucket:
- `clothing-images`

## API Layer

Canonical API routes:
- `POST /api/upload-clothing`
- `POST /api/generate-mannequin`
- `POST /api/generate-outfit`
- `POST /api/generate-outfit-image`
- `POST /api/voice-to-text`
- `POST /api/try-on`

Compatibility UI routes:
- `GET /api/wardrobe`
- `POST /api/wardrobe`
- `GET /api/wardrobe/:id`
- `PATCH /api/wardrobe/:id`
- `GET /api/outfits/history`
- `POST /api/outfits/generate`
- `POST /api/voice/transcribe`

## Important Implementation Notes

- `frontend/lib/server/openRouter.js` owns `callOpenRouter(model, messages)`.
- JSON AI responses use `callOpenRouterJson`, which retries parsing once.
- `frontend/lib/server/supabaseAdmin.js` supports Supabase bearer tokens and a personal fallback user.
- `frontend/lib/api.js` calls same-origin Next API routes.
- `npm run dev` starts only the Next app because API routes live inside Next.

## Task Log

### 2026-04-13

- Built initial full-stack wardrobe assistant.
- Converted persistence to Supabase.
- Removed login UI for personal-app flow.
- Redesigned UI to match Stitch-style mobile dark atelier.
- Fixed stale Next CSS cache causing white screen.
- Rebuilt backend/API layer as Next.js App Router API routes using Supabase and OpenRouter.
- Added API flow documentation, Supabase schema, `.env` templates, and same-origin frontend API client calls.
- Verified `npm run lint --workspace frontend` and `npm run build --workspace frontend` after the Next API migration.
- Filled local runtime env files with Supabase URL, Supabase anon key, Supabase service role key, and OpenRouter key. Secret values are intentionally not recorded in this memory file.
- Added `scripts/seedWardrobe.mjs` with `generateWardrobe`, `generateImage`, `uploadToSupabase`, and `insertItem`.
- Updated Supabase schema with `clothing_items.subcategory` and `clothing-images` bucket creation.
- Added root `seed:wardrobe` script and tests for seed JSON parsing/validation.
- Ran `npm run seed:wardrobe` successfully with OpenRouter image generation through chat completions. Created 40 wardrobe items in Supabase for demo user `00000000-0000-4000-8000-000000000001`.

### 2026-04-14

- Cloned `https://github.com/JoeArmageddon/kalkyaphenun.git`; repository was empty, so the local workspace remains the source of truth for the first production push.
- Fixed app image generation to use OpenRouter chat completions with `modalities: ["image", "text"]`, parse `message.images[0].image_url.url`, upload generated assets to Supabase Storage, and store durable public URLs.
- Added end-to-end `subcategory` handling across AI tagging, Supabase inserts/updates, row mapping, wardrobe UI, item editing, and outfit prompts.
- Added Indian occasion filtering rules for college/date/office/wedding subevents/gym and stronger styling rules for color harmony, fit balance, realism, and Indian context.
- Added `/api/outfits/[id]` and `/final-look/[id]`; outfit result cards now open a dedicated final look page with mannequin preview, piece list, and try-on upload.
- Fixed voice transcription to use OpenRouter's documented base64 `input_audio` chat-completions flow with `openai/gpt-audio-mini`.
- Added try-on fallback generation that uses the stored reference image URL when multimodal image input does not return an image.
- Normalized the live Supabase demo wardrobe tags. Final dataset check: 40 items, 0 duplicate keys, 0 missing product/mannequin images, and coverage for college/date/office/wedding/haldi/mehendi/reception/gym/ethnic.
- Verified flows: wardrobe fetch, upload clothing with AI tagging and mannequin generation, date-night outfit generation with stored outfit images, final-look page load, try-on generation, and voice-to-text.
- Verified `npm test` and `npm run build`.
