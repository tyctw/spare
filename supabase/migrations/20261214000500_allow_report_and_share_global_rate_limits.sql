do $$
declare
  existing_check text;
  existing_no_inherit boolean;
  existing_validated boolean;
begin
  set local lock_timeout = '5s';

  -- The deployed public write quota also guards issue reports and shared links.
  select pg_get_expr(conbin, conrelid), connoinherit, convalidated
    into existing_check, existing_no_inherit, existing_validated
  from pg_constraint
  where conrelid = 'public.api_rate_limits'::regclass
    and contype = 'c'
    and conname = 'api_rate_limits_client_key_or_global_write_check';

  if existing_check is null then
    return;
  end if;

  execute format(
    'alter table public.api_rate_limits
       drop constraint api_rate_limits_client_key_or_global_write_check,
       add constraint api_rate_limits_client_key_or_public_write_check
         check ((%s) or (client_key = %L and action in (%L, %L)))%s%s',
    existing_check,
    'global',
    'write:error_reports',
    'write:shared_reports',
    case when existing_no_inherit then ' no inherit' else '' end,
    case when existing_validated then '' else ' not valid' end
  );
end;
$$;
