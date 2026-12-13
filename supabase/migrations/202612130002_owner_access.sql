begin;
create or replace function public.ps_is_owner() returns boolean
language sql stable security definer set search_path='' as $$
 select ps_private.is_owner()
$$;
revoke execute on function public.ps_is_owner() from public,anon,authenticated;
grant execute on function public.ps_is_owner() to authenticated;

create or replace function public.ps_pack(company text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not ps_private.is_owner() and not exists(
  select 1 from public.premium_access p join auth.users u on p.user_id=u.id
  where p.user_id=auth.uid() and u.email_confirmed_at is not null
   and p.expires_at>now() and u.deleted_at is null
 ) then raise insufficient_privilege; end if;
 return ps_private.pack(company);
end $$;
revoke execute on function public.ps_pack(text) from public,anon,authenticated;
grant execute on function public.ps_pack(text) to authenticated;
commit;