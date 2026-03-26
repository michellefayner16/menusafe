-- is_pro flag (tutorial-friendly) + ensure stripe_customer_id exists for Stripe linkage
-- stripe_customer_id may already exist from 20250324170000_stripe_family_profiles.sql

alter table public.profiles
  add column if not exists is_pro boolean not null default false;

alter table public.profiles
  add column if not exists stripe_customer_id text;

-- Keep is_pro in sync with existing subscription_status
update public.profiles
set is_pro = true
where subscription_status = 'pro' and is_pro is distinct from true;

update public.profiles
set is_pro = false
where coalesce(subscription_status, 'free') <> 'pro' and is_pro is distinct from false;
