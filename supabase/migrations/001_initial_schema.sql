-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ─── Profiles ────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id          uuid references auth.users(id) on delete cascade primary key,
  name        text not null,
  age         integer check (age >= 18 and age <= 99),
  gender      text check (gender in ('male', 'female', 'other')),
  bio         text check (char_length(bio) <= 300),
  photos      text[]  default '{}',
  location    jsonb,
  preferences jsonb   default '{
    "interested_in": ["male","female","other"],
    "age_min": 18,
    "age_max": 50,
    "max_distance_km": 50
  }'::jsonb,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- ─── Swipes ──────────────────────────────────────────────────────────────────
create table if not exists public.swipes (
  id         uuid default uuid_generate_v4() primary key,
  swiper_id  uuid references public.profiles(id) on delete cascade not null,
  swiped_id  uuid references public.profiles(id) on delete cascade not null,
  direction  text check (direction in ('like', 'dislike')) not null,
  created_at timestamptz default now(),
  unique (swiper_id, swiped_id)
);

-- ─── Matches ─────────────────────────────────────────────────────────────────
create table if not exists public.matches (
  id         uuid default uuid_generate_v4() primary key,
  user1_id   uuid references public.profiles(id) on delete cascade not null,
  user2_id   uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique (user1_id, user2_id)
);

-- ─── Messages ────────────────────────────────────────────────────────────────
create table if not exists public.messages (
  id         uuid default uuid_generate_v4() primary key,
  match_id   uuid references public.matches(id) on delete cascade not null,
  sender_id  uuid references public.profiles(id) on delete cascade not null,
  content    text not null,
  read_at    timestamptz,
  created_at timestamptz default now()
);

-- ─── Daily limits ─────────────────────────────────────────────────────────────
create table if not exists public.daily_limits (
  user_id uuid references public.profiles(id) on delete cascade not null,
  date    date not null,
  count   integer default 0,
  primary key (user_id, date)
);

-- ─── Auto-update updated_at ───────────────────────────────────────────────────
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql security definer;

create trigger on_profile_updated
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- ─── Row Level Security ───────────────────────────────────────────────────────
alter table public.profiles     enable row level security;
alter table public.swipes       enable row level security;
alter table public.matches      enable row level security;
alter table public.messages     enable row level security;
alter table public.daily_limits enable row level security;

-- Profiles: all authenticated users can read; only own row writable
create policy "profiles_select" on public.profiles
  for select to authenticated using (true);
create policy "profiles_insert" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
create policy "profiles_update" on public.profiles
  for update to authenticated using (auth.uid() = id);

-- Swipes: own rows only
create policy "swipes_select" on public.swipes
  for select to authenticated using (auth.uid() = swiper_id);
create policy "swipes_insert" on public.swipes
  for insert to authenticated with check (auth.uid() = swiper_id);

-- Matches: both participants can read
create policy "matches_select" on public.matches
  for select to authenticated
  using (auth.uid() = user1_id or auth.uid() = user2_id);

-- Messages: readable and writable only by match participants
create policy "messages_select" on public.messages
  for select to authenticated
  using (
    exists (
      select 1 from public.matches m
      where m.id = match_id
        and (m.user1_id = auth.uid() or m.user2_id = auth.uid())
    )
  );
create policy "messages_insert" on public.messages
  for insert to authenticated
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.matches m
      where m.id = match_id
        and (m.user1_id = auth.uid() or m.user2_id = auth.uid())
    )
  );

-- Daily limits: own row only
create policy "daily_limits_all" on public.daily_limits
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
