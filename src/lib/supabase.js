-- ============================================
-- VOUCH DATABASE SCHEMA
-- Paste this entire file into Supabase SQL Editor
-- ============================================

-- 1. PROFILES
-- Stores user profile information
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text unique not null,
  name text not null default '',
  bio text default '',
  age integer,
  photo_emoji text default '👤',
  height text default '',
  neighborhood text default '',
  from_city text default '',
  tags text[] default '{}',
  questionnaire jsonb default '{}',
  invite_code text unique,
  invited_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

-- 2. FRIENDSHIPS
-- Tracks friend connections (bidirectional)
create table public.friendships (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  friend_id uuid references public.profiles(id) on delete cascade not null,
  status text default 'accepted' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz default now(),
  unique(user_id, friend_id)
);

-- 3. RECOMMENDATIONS
-- When a user recommends someone for their friend
create table public.recommendations (
  id uuid default gen_random_uuid() primary key,
  recommender_id uuid references public.profiles(id) on delete cascade not null,
  for_user_id uuid references public.profiles(id) on delete cascade not null,
  recommended_user_id uuid references public.profiles(id) on delete cascade not null,
  vouch_note text not null default '',
  week_of date not null default date_trunc('week', now())::date,
  created_at timestamptz default now(),
  unique(recommender_id, for_user_id, week_of)
);

-- 4. MATCHES
-- Weekly matches generated from recommendations
create table public.matches (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  matched_user_id uuid references public.profiles(id) on delete cascade not null,
  week_of date not null default date_trunc('week', now())::date,
  status text default 'pending' check (status in ('pending', 'revealed', 'interested', 'passed')),
  revealed_at timestamptz,
  created_at timestamptz default now(),
  unique(user_id, week_of)
);

-- 5. INVITES
-- Invite codes for new users
create table public.invites (
  id uuid default gen_random_uuid() primary key,
  inviter_id uuid references public.profiles(id) on delete cascade not null,
  invite_code text unique not null,
  used_by uuid references public.profiles(id),
  used_at timestamptz,
  created_at timestamptz default now()
);

-- ============================================
-- ROW LEVEL SECURITY (keeps data private)
-- ============================================

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.recommendations enable row level security;
alter table public.matches enable row level security;
alter table public.invites enable row level security;

-- Profiles: anyone can read (for browsing circle), only you can update yours
create policy "Profiles are viewable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

-- Friendships: see your own friendships
create policy "Users can view own friendships"
  on public.friendships for select
  to authenticated
  using (auth.uid() = user_id or auth.uid() = friend_id);

create policy "Users can create friendships"
  on public.friendships for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update own friendships"
  on public.friendships for update
  to authenticated
  using (auth.uid() = user_id or auth.uid() = friend_id);

-- Recommendations: see recs you made or were made for you
create policy "Users can view relevant recommendations"
  on public.recommendations for select
  to authenticated
  using (
    auth.uid() = recommender_id
    or auth.uid() = for_user_id
    or auth.uid() = recommended_user_id
  );

create policy "Users can create recommendations"
  on public.recommendations for insert
  to authenticated
  with check (auth.uid() = recommender_id);

-- Matches: only see your own matches
create policy "Users can view own matches"
  on public.matches for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can update own matches"
  on public.matches for update
  to authenticated
  using (auth.uid() = user_id);

-- Invites: see your own invites
create policy "Users can view own invites"
  on public.invites for select
  to authenticated
  using (auth.uid() = inviter_id or used_by = auth.uid());

create policy "Users can create invites"
  on public.invites for insert
  to authenticated
  with check (auth.uid() = inviter_id);

create policy "Anyone can view invite by code"
  on public.invites for select
  to anon
  using (true);

create policy "Invites can be claimed"
  on public.invites for update
  to authenticated
  using (used_by is null);

-- ============================================
-- FUNCTIONS
-- ============================================

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, invite_code)
  values (
    new.id,
    new.email,
    substr(md5(random()::text), 1, 8)
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Generate 3 invite codes for a new user
create or replace function public.generate_invites_for_user(user_id uuid)
returns void as $$
begin
  for i in 1..3 loop
    insert into public.invites (inviter_id, invite_code)
    values (user_id, substr(md5(random()::text || i::text), 1, 8));
  end loop;
end;
$$ language plpgsql security definer;

-- Count recommendations given this week
create or replace function public.recs_given_this_week(uid uuid)
returns integer as $$
  select count(*)::integer
  from public.recommendations
  where recommender_id = uid
  and week_of = date_trunc('week', now())::date;
$$ language sql security definer;

-- Get friends who need recommendations this week
create or replace function public.friends_needing_recs(uid uuid)
returns table (
  friend_id uuid,
  friend_name text,
  friend_photo text,
  already_recommended boolean
) as $$
  select
    f.friend_id,
    p.name as friend_name,
    p.photo_emoji as friend_photo,
    exists(
      select 1 from public.recommendations r
      where r.recommender_id = uid
      and r.for_user_id = f.friend_id
      and r.week_of = date_trunc('week', now())::date
    ) as already_recommended
  from public.friendships f
  join public.profiles p on p.id = f.friend_id
  where f.user_id = uid
  and f.status = 'accepted'
  union
  select
    f.user_id as friend_id,
    p.name as friend_name,
    p.photo_emoji as friend_photo,
    exists(
      select 1 from public.recommendations r
      where r.recommender_id = uid
      and r.for_user_id = f.user_id
      and r.week_of = date_trunc('week', now())::date
    ) as already_recommended
  from public.friendships f
  join public.profiles p on p.id = f.user_id
  where f.friend_id = uid
  and f.status = 'accepted';
$$ language sql security definer;
