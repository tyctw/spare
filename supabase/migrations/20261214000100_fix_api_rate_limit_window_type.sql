create or replace function public.consume_api_rate_limit(
  requested_client_key text,
  requested_action text,
  requested_window_seconds integer,
  requested_max_requests integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  bucket_number bigint;
  bucket_start public.api_rate_limits.window_start%type;
  current_count integer;
begin
  if requested_client_key is null or requested_client_key = ''
    or requested_action is null or requested_action = ''
    or coalesce(requested_window_seconds, 0) < 1
    or coalesce(requested_max_requests, 0) < 1 then
    return false;
  end if;

  bucket_number := floor(extract(epoch from clock_timestamp()) / requested_window_seconds)::bigint;

  -- Older installations store the start time. The migration-created table
  -- stores the bucket number. Match the existing key so counts carry over.
  if pg_typeof(bucket_start) = 'timestamptz'::regtype then
    bucket_start := to_timestamp(bucket_number * requested_window_seconds);
  else
    bucket_start := bucket_number;
  end if;

  insert into public.api_rate_limits(client_key, action, window_start, request_count, updated_at)
  values (requested_client_key, requested_action, bucket_start, 1, now())
  on conflict (client_key, action, window_start) do update
    set request_count = public.api_rate_limits.request_count + 1,
        updated_at = now()
  returning request_count into current_count;

  return current_count <= requested_max_requests;
end;
$$;

revoke all on function public.consume_api_rate_limit(text, text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_api_rate_limit(text, text, integer, integer)
  to service_role;
