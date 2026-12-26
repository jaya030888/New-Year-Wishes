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
