do $$
declare
  primary_key_definition text;
begin
  select pg_get_constraintdef(oid)
    into primary_key_definition
  from pg_constraint
  where conrelid = 'public.api_rate_limits'::regclass
    and contype = 'p'
    and conname = 'api_rate_limits_pkey';

  if primary_key_definition = 'PRIMARY KEY (client_key, action, window_start)' then
    return;
  end if;

  if primary_key_definition is distinct from 'PRIMARY KEY (client_key, action)' then
    raise exception 'Unexpected primary key on public.api_rate_limits: %', primary_key_definition;
  end if;

  -- Reuse the deployed unique index on the full window key. Replace the
  -- narrower key atomically so old rows and concurrent requests stay valid.
  set local lock_timeout = '5s';
  alter table public.api_rate_limits
    drop constraint api_rate_limits_pkey,
    add constraint api_rate_limits_pkey
      primary key using index api_rate_limits_client_action_window_idx;
end;
$$;
