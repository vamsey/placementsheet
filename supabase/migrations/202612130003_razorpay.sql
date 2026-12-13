begin;
create table ps_private.razorpay_receipts (
 order_id text primary key, payment_id text unique not null,
 sandbox boolean not null, lifetime boolean not null,
 user_id uuid not null, recorded_at timestamptz not null default now()
);
alter table ps_private.razorpay_receipts enable row level security;
revoke all on ps_private.razorpay_receipts from public, anon, authenticated;
create table ps_private.test_access (
 user_id uuid primary key references auth.users(id) on delete cascade,
 expires_at timestamptz not null
);
alter table ps_private.test_access enable row level security;
revoke all on ps_private.test_access from public,anon,authenticated;
create function public.ps_test_pack(uid uuid,company text) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from ps_private.test_access where user_id=uid and expires_at>now())
 then raise insufficient_privilege; end if;
 return ps_private.pack(company);
end $$;
revoke all on function public.ps_test_pack(uuid,text) from public,anon,authenticated;
grant execute on function public.ps_test_pack(uuid,text) to service_role;
create function public.ps_record_payment(uid uuid, oid text, pid text,lifetime boolean,sandbox boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 insert into ps_private.razorpay_receipts(order_id,payment_id,user_id,lifetime,sandbox)
 values(oid,pid,uid,lifetime,sandbox) on conflict do nothing;
 if not found then return; end if;
 if sandbox then
  insert into ps_private.test_access as p(user_id,expires_at)
  values(uid,case when lifetime then 'infinity'::timestamptz else now()+interval '1 month' end)
  on conflict(user_id) do update set expires_at=case when lifetime then 'infinity'::timestamptz else greatest(now(),p.expires_at)+interval '1 month' end;
 else
  insert into public.premium_access as p(user_id,expires_at)
  values(uid,case when lifetime then 'infinity'::timestamptz else now()+interval '1 month' end)
  on conflict(user_id) do update set expires_at=case when lifetime then 'infinity'::timestamptz else greatest(now(),p.expires_at)+interval '1 month' end;
 end if;
end $$;
revoke all on function public.ps_record_payment(uuid,text,text,boolean,boolean) from public, anon, authenticated;
grant execute on function public.ps_record_payment(uuid,text,text,boolean,boolean) to service_role;
commit;
