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
