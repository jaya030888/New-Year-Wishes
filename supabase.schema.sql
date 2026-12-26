/* Generated Supabase schema snapshot from supabase/migrations. */
/* Source of truth: migration files in chronological order. */

/* ===== 20261226215900_initial_schema.sql ===== */
create extension if not exists "pgcrypto" with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text,
  bio text,
  profile_image text,
  accepting_letters boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.letters (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid references public.profiles(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  template_id text,
  title text,
  body text not null,
  ps text,
  signature text,
  stationery jsonb not null default '{}',
  experience jsonb not null default '{}',
  is_anonymous boolean not null default false,
  guest_media_token_hash text,
  guest_media_expires_at timestamptz,
  unlock_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.letters add column if not exists guest_media_token_hash text;
alter table public.letters add column if not exists guest_media_expires_at timestamptz;

create table if not exists public.letter_media (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters(id) on delete cascade,
  kind text not null,
  storage_path text,
  external_url text,
  caption text,
  created_at timestamptz not null default now()
);

create table if not exists public.letter_photos (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters(id) on delete cascade,
  storage_path text not null,
  caption text,
  story text,
  position integer not null default 0
);

create table if not exists public.letter_songs (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters(id) on delete cascade,
  platform text not null,
  url text not null,
  note text
);

create table if not exists public.letter_templates (id text primary key, title text not null, prompts jsonb not null default '[]');
create table if not exists public.open_when_settings (
  letter_id uuid primary key references public.letters(id) on delete cascade,
  occasion text not null,
  unlock_at timestamptz
);

create table if not exists public.secret_pages (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters(id) on delete cascade,
  body text not null
);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'secret_pages_letter_id_key'
      and conrelid = 'public.secret_pages'::regclass
  ) then
    alter table public.secret_pages add constraint secret_pages_letter_id_key unique (letter_id);
  end if;
end $$;

create table if not exists public.letter_replies (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters(id) on delete cascade,
  author_id uuid references public.profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.reactions (
  letter_id uuid references public.letters(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete cascade,
  kind text not null,
  primary key(letter_id, profile_id)
);

create table if not exists public.favorites (
  profile_id uuid references public.profiles(id) on delete cascade,
  letter_id uuid references public.letters(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(profile_id, letter_id)
);

create table if not exists public.memory_timeline_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  entry_date date not null,
  title text not null,
  description text,
  photo_path text,
  location text,
  audio_path text
);

create table if not exists public.memory_locations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text,
  latitude double precision,
  longitude double precision,
  consent_public boolean not null default false
);

create table if not exists public.memory_books (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  cover_design text,
  ordering text not null default 'chronological',
  created_at timestamptz not null default now()
);

create table if not exists public.memory_book_items (
  book_id uuid references public.memory_books(id) on delete cascade,
  letter_id uuid references public.letters(id) on delete cascade,
  position integer not null,
  primary key(book_id, letter_id)
);

create table if not exists public.postcards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  location text,
  photo_path text,
  postcard_date date,
  message text
);

create table if not exists public.future_letters (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid references public.letters(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  unlock_at timestamptz not null,
  sent boolean not null default false
);

create table if not exists public.collaborative_letters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text,
  body text,
  created_at timestamptz not null default now()
);

create table if not exists public.collaborative_contributions (
  id uuid primary key default gen_random_uuid(),
  collaborative_letter_id uuid not null references public.collaborative_letters(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.shared_scrapbooks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.shared_scrapbook_items (
  id uuid primary key default gen_random_uuid(),
  scrapbook_id uuid not null references public.shared_scrapbooks(id) on delete cascade,
  kind text not null,
  content jsonb not null default '{}'
);

create table if not exists public.bucket_lists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null
);

create table if not exists public.bucket_list_items (
  id uuid primary key default gen_random_uuid(),
  bucket_list_id uuid not null references public.bucket_lists(id) on delete cascade,
  text text not null,
  completed boolean not null default false
);

create table if not exists public.user_preferences (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  preferences jsonb not null default '{}'
);

create table if not exists public.page_settings (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  accepting_letters boolean not null default true,
  theme jsonb not null default '{}'
);

alter table public.letters
  add column if not exists status text not null default 'sent'
    check (status in ('draft', 'sent', 'scheduled')),
  add column if not exists sender_name text,
  add column if not exists sent_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

alter table public.open_when_settings
  add column if not exists recipient_trigger text,
  add column if not exists opened_at timestamptz;

create table if not exists public.rate_limit_buckets (
  key text primary key,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0)
);
create index if not exists rate_limit_buckets_window_idx on public.rate_limit_buckets(window_started_at);

create table if not exists public.shared_scrapbook_members (
  scrapbook_id uuid references public.shared_scrapbooks(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete cascade,
  primary key(scrapbook_id, profile_id)
);

create table if not exists public.collaborative_letter_members (
  letter_id uuid references public.collaborative_letters(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete cascade,
  primary key(letter_id, profile_id)
);

create index if not exists letters_recipient_created_idx on public.letters(recipient_id, created_at desc, id desc);
create index if not exists letters_sender_created_idx on public.letters(sender_id, created_at desc, id desc);
create index if not exists letters_recipient_unlock_idx on public.letters(recipient_id, unlock_at) where status = 'scheduled';
create index if not exists letter_media_letter_idx on public.letter_media(letter_id, created_at);
create index if not exists letter_photos_letter_position_idx on public.letter_photos(letter_id, position);
create index if not exists letter_songs_letter_idx on public.letter_songs(letter_id);
create index if not exists secret_pages_letter_idx on public.secret_pages(letter_id);
create index if not exists replies_letter_created_idx on public.letter_replies(letter_id, created_at);
create index if not exists reactions_letter_idx on public.reactions(letter_id);
create index if not exists favorites_letter_idx on public.favorites(letter_id);
create index if not exists timeline_owner_date_idx on public.memory_timeline_entries(owner_id, entry_date desc, id desc);
create index if not exists future_letters_owner_unlock_idx on public.future_letters(owner_id, unlock_at);
create index if not exists future_letters_letter_idx on public.future_letters(letter_id);
create index if not exists memory_books_owner_created_idx on public.memory_books(owner_id, created_at desc);
create index if not exists memory_book_items_letter_idx on public.memory_book_items(letter_id);
create index if not exists collaborative_letters_owner_idx on public.collaborative_letters(owner_id, created_at desc);
create index if not exists collaborative_contributions_letter_idx on public.collaborative_contributions(collaborative_letter_id, created_at);
create index if not exists collaborative_contributions_profile_idx on public.collaborative_contributions(profile_id);
create index if not exists shared_scrapbooks_owner_idx on public.shared_scrapbooks(owner_id, created_at desc);
create index if not exists scrapbook_items_scrapbook_idx on public.shared_scrapbook_items(scrapbook_id);
create index if not exists bucket_lists_owner_idx on public.bucket_lists(owner_id);
create index if not exists bucket_items_list_idx on public.bucket_list_items(bucket_list_id);

alter table public.profiles enable row level security;
alter table public.letters enable row level security;
alter table public.letter_media enable row level security;
alter table public.letter_photos enable row level security;
alter table public.letter_songs enable row level security;
alter table public.letter_templates enable row level security;
alter table public.open_when_settings enable row level security;
alter table public.secret_pages enable row level security;
alter table public.letter_replies enable row level security;
alter table public.reactions enable row level security;
alter table public.favorites enable row level security;
alter table public.memory_timeline_entries enable row level security;
alter table public.memory_locations enable row level security;
alter table public.memory_books enable row level security;
alter table public.memory_book_items enable row level security;
alter table public.postcards enable row level security;
alter table public.future_letters enable row level security;
alter table public.collaborative_letters enable row level security;
alter table public.collaborative_contributions enable row level security;
alter table public.shared_scrapbooks enable row level security;
alter table public.shared_scrapbook_items enable row level security;
alter table public.shared_scrapbook_members enable row level security;
alter table public.collaborative_letter_members enable row level security;
alter table public.bucket_lists enable row level security;
alter table public.bucket_list_items enable row level security;
alter table public.user_preferences enable row level security;
alter table public.page_settings enable row level security;
alter table public.rate_limit_buckets enable row level security;

drop policy if exists profiles_public_read on public.profiles;
create policy profiles_public_read on public.profiles for select to anon, authenticated using (true);
drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles for insert to authenticated
  with check (id = auth.uid() and username ~ '^[a-z0-9_]{3,24}$');
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and username ~ '^[a-z0-9_]{3,24}$');

drop policy if exists letters_participant_read on public.letters;
create or replace function public.is_letter_open(p_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select not exists (
    select 1 from public.open_when_settings o
    where o.letter_id = p_id and o.recipient_trigger is not null and o.opened_at is null
  );
$$;
revoke all on function public.is_letter_open(uuid) from public;
grant execute on function public.is_letter_open(uuid) to authenticated;
create policy letters_participant_read on public.letters for select to authenticated
  using (
    (sender_id = auth.uid()) or
    (recipient_id = auth.uid() and
      status in ('sent', 'scheduled') and (unlock_at is null or unlock_at <= now())
      and public.is_letter_open(id))
  );
drop policy if exists letters_guest_submit on public.letters;
create policy letters_guest_submit on public.letters for insert to anon
  with check (sender_id is null and status = 'sent' and recipient_id is not null);
drop policy if exists letters_sender_insert on public.letters;
create policy letters_sender_insert on public.letters for insert to authenticated
  with check (sender_id = auth.uid() and recipient_id is not null);
drop policy if exists letters_sender_update on public.letters;
create policy letters_sender_update on public.letters for update to authenticated
  using (sender_id = auth.uid()) with check (sender_id = auth.uid());
drop policy if exists letters_sender_delete on public.letters;
create policy letters_sender_delete on public.letters for delete to authenticated
  using (sender_id = auth.uid());

drop policy if exists letter_media_participant_read on public.letter_media;
create policy letter_media_participant_read on public.letter_media for select to authenticated
  using (exists (select 1 from public.letters l where l.id = letter_id and
    (l.sender_id = auth.uid() or (l.recipient_id = auth.uid() and
      l.status in ('sent', 'scheduled') and (l.unlock_at is null or l.unlock_at <= now())
      and public.is_letter_open(l.id)))));
drop policy if exists letter_media_sender_insert on public.letter_media;
create policy letter_media_sender_insert on public.letter_media for insert to authenticated
  with check (exists (select 1 from public.letters l where l.id = letter_id and l.sender_id = auth.uid()));
drop policy if exists letter_media_sender_delete on public.letter_media;
create policy letter_media_sender_delete on public.letter_media for delete to authenticated
  using (exists (select 1 from public.letters l where l.id = letter_id and l.sender_id = auth.uid()));
drop policy if exists letter_photos_participant_read on public.letter_photos;
create policy letter_photos_participant_read on public.letter_photos for select to authenticated
  using (exists (select 1 from public.letters l where l.id = letter_id and
    (l.sender_id = auth.uid() or (l.recipient_id = auth.uid() and
      l.status in ('sent', 'scheduled') and (l.unlock_at is null or l.unlock_at <= now())
      and public.is_letter_open(l.id)))));
drop policy if exists letter_photos_sender_insert on public.letter_photos;
create policy letter_photos_sender_insert on public.letter_photos for insert to authenticated
  with check (exists (select 1 from public.letters l where l.id = letter_id and l.sender_id = auth.uid()));
drop policy if exists letter_photos_sender_delete on public.letter_photos;
create policy letter_photos_sender_delete on public.letter_photos for delete to authenticated
  using (exists (select 1 from public.letters l where l.id = letter_id and l.sender_id = auth.uid()));
drop policy if exists letter_songs_participant_read on public.letter_songs;
create policy letter_songs_participant_read on public.letter_songs for select to authenticated
  using (exists (select 1 from public.letters l where l.id = letter_id and
    (l.sender_id = auth.uid() or (l.recipient_id = auth.uid() and l.status = 'sent'
      and (l.unlock_at is null or l.unlock_at <= now()) and public.is_letter_open(l.id)))));
drop policy if exists letter_songs_sender_insert on public.letter_songs;
create policy letter_songs_sender_insert on public.letter_songs for insert to authenticated
  with check (exists (select 1 from public.letters l where l.id = letter_id and l.sender_id = auth.uid()));
drop policy if exists letter_songs_sender_delete on public.letter_songs;
create policy letter_songs_sender_delete on public.letter_songs for delete to authenticated
  using (exists (select 1 from public.letters l where l.id = letter_id and l.sender_id = auth.uid()));

drop policy if exists templates_public_read on public.letter_templates;
create policy templates_public_read on public.letter_templates for select to anon, authenticated using (true);

drop policy if exists open_when_participant_read on public.open_when_settings;
create policy open_when_participant_read on public.open_when_settings for select to authenticated
  using (exists (select 1 from public.letters l where l.id = letter_id and
    (l.sender_id = auth.uid() or (l.recipient_id = auth.uid() and
      l.status in ('sent', 'scheduled') and (l.unlock_at is null or l.unlock_at <= now())
      and public.is_letter_open(l.id)))));
drop policy if exists secret_pages_participant_read on public.secret_pages;
create policy secret_pages_participant_read on public.secret_pages for select to authenticated
  using (exists (select 1 from public.letters l where l.id = letter_id and
    (l.sender_id = auth.uid() or (l.recipient_id = auth.uid() and
      l.status in ('sent', 'scheduled') and (l.unlock_at is null or l.unlock_at <= now())
      and public.is_letter_open(l.id)))));

drop policy if exists replies_participant_read on public.letter_replies;
create policy replies_participant_read on public.letter_replies for select to authenticated
  using (exists (select 1 from public.letters l where l.id = letter_id and
    (l.sender_id = auth.uid() or l.recipient_id = auth.uid()) and
    l.status in ('sent', 'scheduled') and (l.unlock_at is null or l.unlock_at <= now())));
drop policy if exists replies_recipient_insert on public.letter_replies;
create policy replies_recipient_insert on public.letter_replies for insert to authenticated
  with check (author_id = auth.uid() and exists (
    select 1 from public.letters l where l.id = letter_id
      and l.recipient_id = auth.uid() and l.sender_id is not null and l.status = 'sent'
  ));

drop policy if exists reactions_participant_access on public.reactions;
create policy reactions_participant_access on public.reactions for all to authenticated
  using (profile_id = auth.uid() and exists (select 1 from public.letters l
    where l.id = letter_id and (l.sender_id = auth.uid() or l.recipient_id = auth.uid())))
  with check (profile_id = auth.uid() and exists (select 1 from public.letters l
    where l.id = letter_id and (l.sender_id = auth.uid() or l.recipient_id = auth.uid())));
drop policy if exists favorites_owner_access on public.favorites;
create policy favorites_owner_access on public.favorites for all to authenticated
  using (profile_id = auth.uid() and exists (select 1 from public.letters l
    where l.id = letter_id and (l.sender_id = auth.uid() or l.recipient_id = auth.uid())))
  with check (profile_id = auth.uid() and exists (select 1 from public.letters l
    where l.id = letter_id and (l.sender_id = auth.uid() or l.recipient_id = auth.uid())));

drop policy if exists timeline_owner_access on public.memory_timeline_entries;
create policy timeline_owner_access on public.memory_timeline_entries for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists locations_owner_access on public.memory_locations;
create policy locations_owner_access on public.memory_locations for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists memory_books_owner_access on public.memory_books;
create policy memory_books_owner_access on public.memory_books for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists book_items_owner_access on public.memory_book_items;
create policy book_items_owner_access on public.memory_book_items for all to authenticated
  using (exists (select 1 from public.memory_books b where b.id = book_id and b.owner_id = auth.uid())
    and exists (select 1 from public.letters l where l.id = letter_id
      and (l.recipient_id = auth.uid() or l.sender_id = auth.uid())))
  with check (exists (select 1 from public.memory_books b where b.id = book_id and b.owner_id = auth.uid())
    and exists (select 1 from public.letters l where l.id = letter_id
      and (l.recipient_id = auth.uid() or l.sender_id = auth.uid())));
drop policy if exists postcards_owner_access on public.postcards;
create policy postcards_owner_access on public.postcards for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists future_letters_owner_access on public.future_letters;
create policy future_letters_owner_access on public.future_letters for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists collaborative_letters_member_access on public.collaborative_letters;
create or replace function public.is_collaborative_letter_member(p_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.collaborative_letter_members m
    where m.letter_id = p_id and m.profile_id = auth.uid());
$$;
create or replace function public.owns_collaborative_letter(p_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.collaborative_letters l where l.id = p_id and l.owner_id = auth.uid());
$$;
create or replace function public.is_shared_scrapbook_member(p_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.shared_scrapbook_members m
    where m.scrapbook_id = p_id and m.profile_id = auth.uid());
$$;
create or replace function public.owns_shared_scrapbook(p_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.shared_scrapbooks s where s.id = p_id and s.owner_id = auth.uid());
$$;
revoke all on function public.is_collaborative_letter_member(uuid) from public;
revoke all on function public.owns_collaborative_letter(uuid) from public;
revoke all on function public.is_shared_scrapbook_member(uuid) from public;
revoke all on function public.owns_shared_scrapbook(uuid) from public;
grant execute on function public.is_collaborative_letter_member(uuid) to authenticated;
grant execute on function public.owns_collaborative_letter(uuid) to authenticated;
grant execute on function public.is_shared_scrapbook_member(uuid) to authenticated;
grant execute on function public.owns_shared_scrapbook(uuid) to authenticated;
create policy collaborative_letters_member_access on public.collaborative_letters for all to authenticated
  using (owner_id = auth.uid() or public.is_collaborative_letter_member(id))
  with check (owner_id = auth.uid());
drop policy if exists collaborative_contributions_member_access on public.collaborative_contributions;
create policy collaborative_contributions_member_access on public.collaborative_contributions for all to authenticated
  using (exists (select 1 from public.collaborative_letters l where l.id = collaborative_letter_id
    and (l.owner_id = auth.uid() or public.is_collaborative_letter_member(l.id))))
  with check (profile_id = auth.uid() and exists (select 1 from public.collaborative_letters l
    where l.id = collaborative_letter_id and (l.owner_id = auth.uid() or public.is_collaborative_letter_member(l.id))));
drop policy if exists scrapbook_member_access on public.shared_scrapbooks;
create policy scrapbook_member_access on public.shared_scrapbooks for all to authenticated
  using (owner_id = auth.uid() or public.is_shared_scrapbook_member(id))
  with check (owner_id = auth.uid());
drop policy if exists scrapbook_item_member_access on public.shared_scrapbook_items;
create policy scrapbook_item_member_access on public.shared_scrapbook_items for all to authenticated
  using (exists (select 1 from public.shared_scrapbooks s where s.id = scrapbook_id
    and (s.owner_id = auth.uid() or public.is_shared_scrapbook_member(s.id))))
  with check (exists (select 1 from public.shared_scrapbooks s where s.id = scrapbook_id
    and (s.owner_id = auth.uid() or public.is_shared_scrapbook_member(s.id))));
drop policy if exists scrapbook_members_owner_manage on public.shared_scrapbook_members;
create policy scrapbook_members_owner_manage on public.shared_scrapbook_members for all to authenticated
  using (public.owns_shared_scrapbook(scrapbook_id))
  with check (public.owns_shared_scrapbook(scrapbook_id));
drop policy if exists collaborative_members_owner_manage on public.collaborative_letter_members;
create policy collaborative_members_owner_manage on public.collaborative_letter_members for all to authenticated
  using (public.owns_collaborative_letter(letter_id))
  with check (public.owns_collaborative_letter(letter_id));

drop policy if exists bucket_lists_owner_access on public.bucket_lists;
create policy bucket_lists_owner_access on public.bucket_lists for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists bucket_items_owner_access on public.bucket_list_items;
create policy bucket_items_owner_access on public.bucket_list_items for all to authenticated
  using (exists (select 1 from public.bucket_lists b where b.id = bucket_list_id and b.owner_id = auth.uid()))
  with check (exists (select 1 from public.bucket_lists b where b.id = bucket_list_id and b.owner_id = auth.uid()));
drop policy if exists preferences_owner_access on public.user_preferences;
create policy preferences_owner_access on public.user_preferences for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
drop policy if exists page_settings_public_read on public.page_settings;
create policy page_settings_public_read on public.page_settings for select to anon, authenticated using (true);
drop policy if exists page_settings_owner_manage on public.page_settings;
create policy page_settings_owner_manage on public.page_settings for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  base_username text;
  candidate text;
begin
  base_username := lower(regexp_replace(
    coalesce(new.raw_user_meta_data ->> 'username', split_part(coalesce(new.email, 'friend'), '@', 1)),
    '[^a-zA-Z0-9_]', '', 'g'
  ));
  base_username := left(coalesce(nullif(base_username, ''), 'friend'), 18);
  candidate := base_username;
  loop
    insert into public.profiles (id, username, display_name)
    values (new.id, candidate, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, ''), '@', 1)))
    on conflict (username) do nothing;
    exit when found;
    candidate := left(base_username, 17) || '_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
  end loop;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users for each row execute function public.create_profile_for_new_user();

create or replace function public.keep_profile_username_permanent()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if new.username is distinct from old.username then
    raise exception 'A personal letter-box username is permanent.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
drop trigger if exists profiles_username_is_permanent on public.profiles;
create trigger profiles_username_is_permanent
  before update of username on public.profiles
  for each row execute function public.keep_profile_username_permanent();

revoke insert on public.letters from anon, authenticated;

drop function if exists public.submit_letter(text,text,text,text,text,text,jsonb,boolean,text,timestamptz,text);
drop function if exists public.submit_letter(text,text,text,text,text,text,jsonb,boolean,text,timestamptz);
drop function if exists public.submit_letter(text,text,text,text,text,text,jsonb,boolean,text,timestamptz,text);
drop function if exists public.submit_letter(text,text,text,text,text,text,jsonb,boolean,text,timestamptz,text,text,text,text,text);
create or replace function public.submit_letter(
  p_recipient_username text,
  p_title text,
  p_body text,
  p_template_id text default null,
  p_ps text default null,
  p_signature text default null,
  p_stationery jsonb default '{}'::jsonb,
  p_is_anonymous boolean default false,
  p_sender_name text default null,
  p_unlock_at timestamptz default null,
  p_recipient_trigger text default null,
  p_guest_media_token text default null,
  p_song_url text default null,
  p_song_note text default null,
  p_secret_page text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  recipient public.profiles%rowtype;
  new_letter_id uuid;
  v_request_count integer;
  rate_identity text;
  request_headers jsonb;
begin
  if length(trim(coalesce(p_body, ''))) < 1 or length(p_body) > 30000 then
    raise exception 'Letter text must be between 1 and 30000 characters.';
  end if;
  if length(coalesce(p_title, '')) > 200 or length(coalesce(p_ps, '')) > 3000 then
    raise exception 'Letter title or P.S. is too long.';
  end if;
  if octet_length(coalesce(p_stationery, '{}'::jsonb)::text) > 2000 then
    raise exception 'Stationery settings are too large.';
  end if;
  if p_guest_media_token is not null and (auth.uid() is not null or p_guest_media_token !~ '^[0-9a-f]{64}$') then
    raise exception 'Invalid guest media authorization.';
  end if;
  if length(coalesce(p_secret_page, '')) > 5000 then
    raise exception 'The hidden message is too long.';
  end if;
  if p_song_url is not null and (
    length(p_song_url) > 2048 or
    p_song_url !~* '^https://([a-z0-9-]+\.)*(spotify\.com|youtube\.com|youtu\.be)(/|$)'
  ) then
    raise exception 'Only valid Spotify and YouTube links are accepted.';
  end if;
  if length(coalesce(p_song_note, '')) > 500 then
    raise exception 'The song note is too long.';
  end if;
  if p_recipient_trigger is not null and p_recipient_trigger not in (
    'Open when you''re sad', 'Open when you miss me', 'Open when you need motivation',
    'Open when you want to laugh', 'Open when you need a reminder'
  ) then
    raise exception 'Unsupported open-when prompt.';
  end if;
  if p_unlock_at is not null and p_unlock_at > now() + interval '10 years' then
    raise exception 'Unlock date cannot be more than 10 years in the future.';
  end if;

  select * into recipient from public.profiles
  where username = lower(p_recipient_username) and accepting_letters = true;
  if recipient.id is null then raise exception 'Recipient not found or not accepting letters.'; end if;

  request_headers := coalesce(nullif(current_setting('request.headers', true), '')::jsonb, '{}'::jsonb);
  rate_identity := coalesce(
    auth.uid()::text,
    split_part(coalesce(request_headers ->> 'x-forwarded-for', request_headers ->> 'cf-connecting-ip', 'unknown-client'), ',', 1)
  );
  insert into public.rate_limit_buckets as bucket (key, window_started_at, request_count)
  values (encode(extensions.digest(rate_identity, 'sha256'), 'hex'), now(), 1)
  on conflict (key) do update
    set request_count = case
      when bucket.window_started_at < now() - interval '5 minutes' then 1
      else bucket.request_count + 1
    end,
    window_started_at = case
      when bucket.window_started_at < now() - interval '5 minutes' then now()
      else bucket.window_started_at
    end
  returning bucket.request_count into v_request_count;
  if v_request_count > 8 then raise exception 'Letter submission rate limit exceeded.'; end if;
  if random() < 0.05 then
    delete from public.rate_limit_buckets where window_started_at < now() - interval '1 day';
  end if;

  insert into public.letters (
    recipient_id, sender_id, template_id, title, body, ps, signature,
    stationery, is_anonymous, sender_name, status, unlock_at, sent_at, guest_media_token_hash, guest_media_expires_at
  ) values (
    recipient.id, auth.uid(), p_template_id, nullif(p_title, ''), p_body,
    nullif(p_ps, ''), nullif(p_signature, ''), coalesce(p_stationery, '{}'::jsonb),
    coalesce(p_is_anonymous, false),
    case when coalesce(p_is_anonymous, false) then null
      else coalesce(nullif(p_sender_name, ''), (select display_name from public.profiles where id = auth.uid()))
    end,
    case when p_unlock_at is not null and p_unlock_at > now() then 'scheduled' else 'sent' end,
    p_unlock_at,
    case when p_unlock_at is null or p_unlock_at <= now() then now() else null end,
    case when auth.uid() is null and p_guest_media_token is not null
      then encode(extensions.digest(p_guest_media_token, 'sha256'), 'hex') else null end,
    case when auth.uid() is null and p_guest_media_token is not null
      then now() + interval '24 hours' else null end
  ) returning id into new_letter_id;

  if p_recipient_trigger is not null then
    insert into public.open_when_settings(letter_id, occasion, recipient_trigger, unlock_at)
    values (new_letter_id, p_recipient_trigger, p_recipient_trigger, p_unlock_at);
  end if;

  if p_song_url is not null then
    insert into public.letter_songs(letter_id, platform, url, note)
    values (
      new_letter_id,
      case when p_song_url ~* '^https://([^/]*\.)?spotify\.com/' then 'spotify' else 'youtube' end,
      p_song_url,
      nullif(p_song_note, '')
    );
  end if;

  if nullif(p_secret_page, '') is not null then
    insert into public.secret_pages(letter_id, body)
    values (new_letter_id, p_secret_page);
  end if;

  return new_letter_id;
end;
$$;

revoke all on function public.submit_letter(text,text,text,text,text,text,jsonb,boolean,text,timestamptz,text,text,text,text,text) from public;
grant execute on function public.submit_letter(text,text,text,text,text,text,jsonb,boolean,text,timestamptz,text,text,text,text,text) to anon, authenticated;

create or replace function public.open_when_letter(p_letter_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  recipient_id uuid;
  unlock_time timestamptz;
begin
  select l.recipient_id, l.unlock_at into recipient_id, unlock_time
  from public.letters l where l.id = p_letter_id and l.status in ('sent', 'scheduled');
  if recipient_id is null or recipient_id <> auth.uid() then
    raise exception 'Letter not found or you are not its recipient.';
  end if;
  if unlock_time is not null and unlock_time > now() then
    raise exception 'This letter is still sealed until its scheduled date.';
  end if;
  update public.open_when_settings set opened_at = now()
  where letter_id = p_letter_id and recipient_trigger is not null and opened_at is null;
  if not found then raise exception 'This letter does not have an unopened open-when prompt.'; end if;
  return true;
end;
$$;
revoke all on function public.open_when_letter(uuid) from public;
grant execute on function public.open_when_letter(uuid) to authenticated;

create or replace function public.get_open_when_state(p_letter_id uuid)
returns table(is_recipient boolean, is_sender boolean, is_locked boolean, prompt text, unlock_at timestamptz)
language sql
security definer
set search_path = public, pg_temp
as $$
  select l.recipient_id = auth.uid(),
         l.sender_id = auth.uid(),
         l.recipient_id = auth.uid() and (
           (l.unlock_at is not null and l.unlock_at > now()) or
           (o.recipient_trigger is not null and o.opened_at is null)
         ),
         o.recipient_trigger,
         l.unlock_at
  from public.letters l
  left join public.open_when_settings o on o.letter_id = l.id
  where l.id = p_letter_id and (l.recipient_id = auth.uid() or l.sender_id = auth.uid());
$$;
revoke all on function public.get_open_when_state(uuid) from public;
grant execute on function public.get_open_when_state(uuid) to authenticated;

drop function if exists public.check_media_upload_rate();
create or replace function public.check_media_upload_rate(p_guest_identity text default null)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_rate_limit_count integer;
  rate_key text;
begin
  if auth.uid() is not null then
    rate_key := 'media:' || auth.uid()::text;
  elsif auth.role() = 'service_role' and p_guest_identity ~ '^[0-9a-f]{64}$' then
    rate_key := 'media:guest:' || p_guest_identity;
  else
    raise exception 'Authentication is required for media uploads.';
  end if;
  insert into public.rate_limit_buckets as bucket (key, window_started_at, request_count)
  values (rate_key, now(), 1)
  on conflict (key) do update
    set request_count = case
      when bucket.window_started_at < now() - interval '1 hour' then 1
      else bucket.request_count + 1
    end,
    window_started_at = case
      when bucket.window_started_at < now() - interval '1 hour' then now()
      else bucket.window_started_at
    end
  returning bucket.request_count into v_rate_limit_count;
  if v_rate_limit_count > 12 then raise exception 'Media upload rate limit exceeded.'; end if;
  return true;
end;
$$;
revoke all on function public.check_media_upload_rate(text) from public;
grant execute on function public.check_media_upload_rate(text) to authenticated, service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('letter-media', 'letter-media', false, 52428800,
  array['image/jpeg','image/png','image/webp','image/avif','audio/webm','audio/ogg','audio/mpeg','audio/mp4','audio/wav','video/webm','video/mp4'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists letter_media_storage_read on storage.objects;
create policy letter_media_storage_read on storage.objects for select to authenticated
  using (bucket_id = 'letter-media' and exists (
    select 1 from public.letters l where l.id::text = (storage.foldername(name))[1]
      and (l.sender_id = auth.uid() or (l.recipient_id = auth.uid() and
        l.status in ('sent', 'scheduled') and (l.unlock_at is null or l.unlock_at <= now())
        and public.is_letter_open(l.id))
      )
  ));
drop policy if exists letter_media_storage_insert on storage.objects;
create policy letter_media_storage_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'letter-media' and exists (
    select 1 from public.letters l where l.id::text = (storage.foldername(name))[1]
      and l.sender_id = auth.uid() and l.status in ('sent', 'scheduled')
  ));
drop policy if exists letter_media_storage_delete on storage.objects;
create policy letter_media_storage_delete on storage.objects for delete to authenticated
  using (bucket_id = 'letter-media' and exists (
    select 1 from public.letters l where l.id::text = (storage.foldername(name))[1]
      and l.sender_id = auth.uid()
  ));

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.profiles, public.letter_templates, public.page_settings to anon;
revoke all on public.rate_limit_buckets from anon, authenticated;
revoke insert on public.letters from anon, authenticated;

/* ===== 20261226220000_fix_media_upload_rate_count_reference.sql ===== */
create or replace function public.check_media_upload_rate(p_guest_identity text default null)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_request_count integer;
  rate_key text;
begin
  if auth.uid() is not null then
    rate_key := 'media:' || auth.uid()::text;
  elsif auth.role() = 'service_role' and p_guest_identity ~ '^[0-9a-f]{64}$' then
    rate_key := 'media:guest:' || p_guest_identity;
  else
    raise exception 'Authentication is required for media uploads.';
  end if;
  insert into public.rate_limit_buckets as bucket (key, window_started_at, request_count)
  values (rate_key, now(), 1)
  on conflict (key) do update
    set request_count = case
      when bucket.window_started_at < now() - interval '1 hour' then 1
      else bucket.request_count + 1
    end,
    window_started_at = case
      when bucket.window_started_at < now() - interval '1 hour' then now()
      else bucket.window_started_at
    end
  returning bucket.request_count into v_request_count;
  if v_request_count > 12 then raise exception 'Media upload rate limit exceeded.'; end if;
  return true;
end;
$$;
revoke all on function public.check_media_upload_rate(text) from public;
grant execute on function public.check_media_upload_rate(text) to authenticated, service_role;

/* ===== 20261226221652_harden_media_rate_limit_counter.sql ===== */
create or replace function public.check_media_upload_rate(p_guest_identity text default null)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_rate_limit_count integer;
  rate_key text;
begin
  if auth.uid() is not null then
    rate_key := 'media:' || auth.uid()::text;
  elsif auth.role() = 'service_role' and p_guest_identity ~ '^[0-9a-f]{64}$' then
    rate_key := 'media:guest:' || p_guest_identity;
  else
    raise exception 'Authentication is required for media uploads.';
  end if;

  insert into public.rate_limit_buckets as bucket (key, window_started_at, request_count)
  values (rate_key, now(), 1)
  on conflict (key) do update
    set request_count = case
      when bucket.window_started_at < now() - interval '1 hour' then 1
      else bucket.request_count + 1
    end,
    window_started_at = case
      when bucket.window_started_at < now() - interval '1 hour' then now()
      else bucket.window_started_at
    end
  returning bucket.request_count into v_rate_limit_count;

  if v_rate_limit_count > 12 then raise exception 'Media upload rate limit exceeded.'; end if;
  return true;
end;
$$;

revoke all on function public.check_media_upload_rate(text) from public;
grant execute on function public.check_media_upload_rate(text) to authenticated, service_role;

/* ===== 20261226223000_qualify_letter_rate_bucket_count.sql ===== */
create or replace function public.submit_letter(
  p_recipient_username text,
  p_title text,
  p_body text,
  p_template_id text default null,
  p_ps text default null,
  p_signature text default null,
  p_stationery jsonb default '{}'::jsonb,
  p_is_anonymous boolean default false,
  p_sender_name text default null,
  p_unlock_at timestamptz default null,
  p_recipient_trigger text default null,
  p_guest_media_token text default null,
  p_song_url text default null,
  p_song_note text default null,
  p_secret_page text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  recipient public.profiles%rowtype;
  new_letter_id uuid;
  v_request_count integer;
  rate_identity text;
  request_headers jsonb;
begin
  if length(trim(coalesce(p_body, ''))) < 1 or length(p_body) > 30000 then
    raise exception 'Letter text must be between 1 and 30000 characters.';
  end if;
  if length(coalesce(p_title, '')) > 200 or length(coalesce(p_ps, '')) > 3000 then
    raise exception 'Letter title or P.S. is too long.';
  end if;
  if octet_length(coalesce(p_stationery, '{}'::jsonb)::text) > 2000 then
    raise exception 'Stationery settings are too large.';
  end if;
  if p_guest_media_token is not null and (auth.uid() is not null or p_guest_media_token !~ '^[0-9a-f]{64}$') then
    raise exception 'Invalid guest media authorization.';
  end if;
  if length(coalesce(p_secret_page, '')) > 5000 then
    raise exception 'The hidden message is too long.';
  end if;
  if p_song_url is not null and (
    length(p_song_url) > 2048 or
    p_song_url !~* '^https://([a-z0-9-]+\.)*(spotify\.com|youtube\.com|youtu\.be)(/|$)'
  ) then
    raise exception 'Only valid Spotify and YouTube links are accepted.';
  end if;
  if length(coalesce(p_song_note, '')) > 500 then
    raise exception 'The song note is too long.';
  end if;
  if p_recipient_trigger is not null and p_recipient_trigger not in (
    'Open when you''re sad', 'Open when you miss me', 'Open when you need motivation',
    'Open when you want to laugh', 'Open when you need a reminder'
  ) then
    raise exception 'Unsupported open-when prompt.';
  end if;
  if p_unlock_at is not null and p_unlock_at > now() + interval '10 years' then
    raise exception 'Unlock date cannot be more than 10 years in the future.';
  end if;

  select * into recipient from public.profiles
  where username = lower(p_recipient_username) and accepting_letters = true;
  if recipient.id is null then raise exception 'Recipient not found or not accepting letters.'; end if;

  request_headers := coalesce(nullif(current_setting('request.headers', true), '')::jsonb, '{}'::jsonb);
  rate_identity := coalesce(
    auth.uid()::text,
    split_part(coalesce(request_headers ->> 'x-forwarded-for', request_headers ->> 'cf-connecting-ip', 'unknown-client'), ',', 1)
  );
  insert into public.rate_limit_buckets as bucket (key, window_started_at, request_count)
  values (encode(extensions.digest(rate_identity, 'sha256'), 'hex'), now(), 1)
  on conflict (key) do update
    set request_count = case
      when bucket.window_started_at < now() - interval '5 minutes' then 1
      else bucket.request_count + 1
    end,
    window_started_at = case
      when bucket.window_started_at < now() - interval '5 minutes' then now()
      else bucket.window_started_at
    end
  returning bucket.request_count into v_request_count;
  if v_request_count > 8 then raise exception 'Letter submission rate limit exceeded.'; end if;
  if random() < 0.05 then
    delete from public.rate_limit_buckets where window_started_at < now() - interval '1 day';
  end if;

  insert into public.letters (
    recipient_id, sender_id, template_id, title, body, ps, signature,
    stationery, is_anonymous, sender_name, status, unlock_at, sent_at, guest_media_token_hash, guest_media_expires_at
  ) values (
    recipient.id, auth.uid(), p_template_id, nullif(p_title, ''), p_body,
    nullif(p_ps, ''), nullif(p_signature, ''), coalesce(p_stationery, '{}'::jsonb),
    coalesce(p_is_anonymous, false),
    case when coalesce(p_is_anonymous, false) then null
      else coalesce(nullif(p_sender_name, ''), (select display_name from public.profiles where id = auth.uid()))
    end,
    case when p_unlock_at is not null and p_unlock_at > now() then 'scheduled' else 'sent' end,
    p_unlock_at,
    case when p_unlock_at is null or p_unlock_at <= now() then now() else null end,
    case when auth.uid() is null and p_guest_media_token is not null
      then encode(extensions.digest(p_guest_media_token, 'sha256'), 'hex') else null end,
    case when auth.uid() is null and p_guest_media_token is not null
      then now() + interval '24 hours' else null end
  ) returning id into new_letter_id;

  if p_recipient_trigger is not null then
    insert into public.open_when_settings(letter_id, occasion, recipient_trigger, unlock_at)
    values (new_letter_id, p_recipient_trigger, p_recipient_trigger, p_unlock_at);
  end if;

  if p_song_url is not null then
    insert into public.letter_songs(letter_id, platform, url, note)
    values (
      new_letter_id,
      case when p_song_url ~* '^https://([^/]*\.)?spotify\.com/' then 'spotify' else 'youtube' end,
      p_song_url,
      nullif(p_song_note, '')
    );
  end if;

  if nullif(p_secret_page, '') is not null then
    insert into public.secret_pages(letter_id, body)
    values (new_letter_id, p_secret_page);
  end if;

  return new_letter_id;
end;
$$;

revoke all on function public.submit_letter(text,text,text,text,text,text,jsonb,boolean,text,timestamptz,text,text,text,text,text) from public;
grant execute on function public.submit_letter(text,text,text,text,text,text,jsonb,boolean,text,timestamptz,text,text,text,text,text) to anon, authenticated;
