-- Safe to run again: every statement checks before it creates.

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  pi_uid text not null unique,
  username text not null,
  banned_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  token_hash bytea primary key,
  user_id uuid not null references users on delete cascade,
  expires_at timestamptz not null
);

create table if not exists visits (
  id uuid primary key default gen_random_uuid(),
  renter_id uuid not null references users,
  viewer_id uuid references users,
  area text not null,
  -- Shown only to the renter and the accepted viewer. Cleared when the visit ends.
  address text,
  visit_date date not null,
  slot text not null,
  questions jsonb not null,
  price numeric(12, 7) not null,
  status text not null default 'posted' check (
    status in ('posted', 'paid', 'accepted', 'at_flat', 'report_ready', 'closed', 'cancelled', 'disputed')
  ),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  accepted_at timestamptz,
  arrived_at timestamptz,
  reported_at timestamptz,
  ended_at timestamptz
);

create index if not exists visits_open on visits (visit_date) where status = 'paid';
create index if not exists visits_renter on visits (renter_id);
create index if not exists visits_viewer on visits (viewer_id);

create table if not exists photos (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references visits on delete cascade,
  kind text not null check (kind in ('advert', 'check', 'answer')),
  data bytea not null,
  created_at timestamptz not null default now()
);

create index if not exists photos_visit on photos (visit_id);

create table if not exists checks (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references visits on delete cascade,
  instruction text not null,
  code text not null,
  issued_at timestamptz not null default now(),
  due_at timestamptz not null,
  answered_at timestamptz,
  photo_id uuid references photos on delete set null
);

create index if not exists checks_visit on checks (visit_id);

create table if not exists reports (
  visit_id uuid primary key references visits on delete cascade,
  same_as_advert text not null check (same_as_advert in ('yes', 'no', 'not_sure')),
  answers jsonb not null,
  notes jsonb not null,
  door_opened_by text not null,
  left_early boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references visits,
  user_id uuid not null references users,
  direction text not null check (direction in ('visit_fee', 'payout', 'refund')),
  amount numeric(12, 7) not null,
  pi_payment_id text unique,
  txid text,
  status text not null check (status in ('pending', 'approved', 'submitted', 'completed', 'cancelled', 'failed')),
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One fee, one payout and one refund at most per visit.
create unique index if not exists payments_one_each on payments (visit_id, direction)
  where status <> 'cancelled';

create table if not exists flags (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references visits on delete cascade,
  user_id uuid not null references users,
  reason text not null,
  created_at timestamptz not null default now()
);

-- A scrambled mark that matches two visits to one address. It outlives the address, for 60 days.
alter table visits add column if not exists address_mark text;
create index if not exists visits_address on visits (address_mark) where address_mark is not null;

-- Only one worker may move an app payment forward at a time.
alter table payments add column if not exists locked_until timestamptz;
