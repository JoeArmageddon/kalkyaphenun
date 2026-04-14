create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique
);

create table if not exists public.clothing_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  image_url text not null,
  mannequin_url text,
  category text not null,
  subcategory text not null,
  color text not null,
  fit text not null,
  style text not null,
  formality text not null default 'casual',
  layering text not null default 'base',
  weather jsonb not null default '["all"]'::jsonb,
  aesthetic text not null default 'minimal',
  occasion_tags jsonb not null default '[]'::jsonb,
  season jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  items jsonb not null default '[]'::jsonb,
  description text not null,
  image_url text,
  created_at timestamptz not null default now()
);

alter table public.users enable row level security;
alter table public.clothing_items enable row level security;
alter table public.outfits enable row level security;

alter table public.clothing_items add column if not exists subcategory text;
update public.clothing_items
set subcategory = category
where subcategory is null;
alter table public.clothing_items alter column subcategory set not null;
alter table public.clothing_items add column if not exists formality text default 'casual';
update public.clothing_items set formality = 'casual' where formality is null;
alter table public.clothing_items alter column formality set not null;
alter table public.clothing_items add column if not exists layering text default 'base';
update public.clothing_items set layering = 'base' where layering is null;
alter table public.clothing_items alter column layering set not null;
alter table public.clothing_items add column if not exists weather jsonb default '["all"]'::jsonb;
update public.clothing_items set weather = '["all"]'::jsonb where weather is null;
alter table public.clothing_items alter column weather set not null;
alter table public.clothing_items add column if not exists aesthetic text default 'minimal';
update public.clothing_items set aesthetic = 'minimal' where aesthetic is null;
alter table public.clothing_items alter column aesthetic set not null;

drop policy if exists "Users can read own profile" on public.users;
create policy "Users can read own profile"
on public.users for select
to authenticated
using (auth.uid() = id);

drop policy if exists "Users can read own clothing" on public.clothing_items;
create policy "Users can read own clothing"
on public.clothing_items for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users can manage own clothing" on public.clothing_items;
create policy "Users can manage own clothing"
on public.clothing_items for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can read own outfits" on public.outfits;
create policy "Users can read own outfits"
on public.outfits for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users can manage own outfits" on public.outfits;
create policy "Users can manage own outfits"
on public.outfits for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
values ('clothing-images', 'clothing-images', true)
on conflict (id) do update
set public = true;
