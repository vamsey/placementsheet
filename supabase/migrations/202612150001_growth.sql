begin;
create table ps_private.invites (
 inviter uuid primary key references auth.users on delete cascade,
 code uuid unique not null default gen_random_uuid()
);
create table ps_private.referrals (
 buyer uuid primary key references auth.users on delete cascade,
 inviter uuid not null references auth.users on delete cascade,
 rewarded_at timestamptz, check(buyer<>inviter)
);
create table ps_private.activity (
 browser uuid not null, stage text not null, day date default current_date,
 customer uuid, seen timestamptz default now(), primary key(browser,stage,day)
);
create index on ps_private.activity(day);
alter table ps_private.invites enable row level security;
alter table ps_private.referrals enable row level security;
alter table ps_private.activity enable row level security;
revoke all on ps_private.invites,ps_private.referrals,ps_private.activity from public,anon,authenticated;

create function public.ps_invite() returns uuid language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from auth.users where id=auth.uid() and email_confirmed_at is not null) then raise insufficient_privilege; end if;
 insert into ps_private.invites(inviter) values(auth.uid()) on conflict do nothing;
 return (select code from ps_private.invites where inviter=auth.uid());
end $$;

create function public.ps_attribute(token uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise insufficient_privilege; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 insert into ps_private.referrals(buyer,inviter)
 select auth.uid(),i.inviter from ps_private.invites i
 where i.code=token and i.inviter<>auth.uid()
 and exists(select from auth.users where id=auth.uid() and email_confirmed_at is not null)
 and not exists(select from ps_private.razorpay_receipts where user_id=auth.uid() and not sandbox)
 on conflict do nothing;
end $$;

create function ps_private.reward_referrer() returns trigger language plpgsql security definer set search_path='' as $$
declare recipient uuid;
begin
 if new.sandbox then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,0));
 update ps_private.referrals set rewarded_at=now() where buyer=new.user_id and rewarded_at is null
 returning inviter into recipient;
 if recipient is not null then
  insert into public.premium_access as p(user_id,expires_at) values(recipient,now()+interval '7 days')
  on conflict(user_id) do update set expires_at=greatest(p.expires_at,now())+interval '7 days';
 end if;
 return new;
end $$;
create trigger reward_first_purchase after insert on ps_private.razorpay_receipts
 for each row execute function ps_private.reward_referrer();

create function public.ps_track(visitor uuid, step text) returns void language plpgsql security definer set search_path='' as $$
begin
 if step not in ('visit','preview','checkout') then return; end if;
 delete from ps_private.activity where day<current_date-29;
 insert into ps_private.activity as a(browser,stage,customer) values(visitor,step,case when step='checkout' then auth.uid() end)
 on conflict(browser,stage,day) do update set customer=coalesce(a.customer,excluded.customer);
end $$;

create function public.ps_growth() returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not ps_private.is_owner() or auth.uid() is null then raise insufficient_privilege; end if;
 return (
 with a as (select * from ps_private.activity where day>=current_date-29),
 sales as (select * from ps_private.razorpay_receipts where not sandbox and recorded_at>=current_date-29),
 checkouts as (select customer,min(seen) started from a where stage='checkout' and customer is not null group by customer)
 select jsonb_build_object(
 'Visitors',(select count(distinct browser) from a where stage='visit'),
 'Preview visitors',(select count(distinct browser) from a where stage='preview'),
 'Checkout accounts',(select count(*) from checkouts),
 'Checkout conversion',(select coalesce(round(100.0*count(*) filter(where exists(select from sales where user_id=customer and recorded_at>=started))/nullif(count(*),0),1)::text||'%','—') from checkouts),
 'Live purchases',(select count(*) from sales),
 'Referral rewards',(select count(*) from ps_private.referrals where rewarded_at>=current_date-29))
 );
end $$;
revoke all on function public.ps_invite(),public.ps_attribute(uuid),public.ps_growth(),public.ps_track(uuid,text),ps_private.reward_referrer() from public,anon,authenticated;
grant execute on function public.ps_invite(),public.ps_attribute(uuid),public.ps_growth(),public.ps_track(uuid,text) to authenticated;
grant execute on function public.ps_track(uuid,text) to anon;
commit;
