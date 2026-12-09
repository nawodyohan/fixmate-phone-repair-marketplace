-- =============================================================================
-- FixMate - Supabase schema (tables, security, triggers, realtime)
--
-- Paste this whole file into  Supabase > SQL Editor > New query  and press Run.
-- It is safe to run again: it rebuilds the FixMate tables from scratch (demo
-- data is re-created by supabase/seed.sql and `npm run demo:users`).
--
-- One database serves BOTH the web app and the Expo mobile app, so whatever
-- one of them writes shows up in the other through Supabase Realtime.
-- =============================================================================

-- ---------------------------------------------------------------- clean slate
drop trigger if exists fm_on_auth_user_created on auth.users;

drop table if exists public.reports, public.favorites, public.notifications,
  public.messages, public.reviews, public.quotations, public.requests,
  public.parts, public.suppliers, public.technicians, public.profiles cascade;

-- ------------------------------------------------------------------- helpers
create or replace function public.fm_id(prefix text) returns text
language sql volatile as $$
  select prefix || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)
$$;

-- Great-circle distance in km, one decimal. Null when a coordinate is missing.
create or replace function public.fm_distance_km(lat1 float8, lng1 float8, lat2 float8, lng2 float8)
returns float8
language sql immutable as $$
  select case
    when lat1 is null or lng1 is null or lat2 is null or lng2 is null then null
    else round((2 * 6371 * asin(least(1, sqrt(
      power(sin(radians(lat2 - lat1) / 2), 2) +
      cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
    ))))::numeric, 1)::float8
  end
$$;

-- ------------------------------------------------------------------- tables
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  name          text not null,
  email         text not null,
  phone         text,
  role          text not null default 'customer'
                check (role in ('customer', 'technician', 'supplier', 'admin')),
  area          text,
  joined        date not null default current_date,
  blocked       boolean not null default false,
  technician_id text,
  supplier_id   text
);

create table public.technicians (
  id                  text primary key default public.fm_id('t'),
  user_id             uuid references auth.users(id) on delete set null,
  name                text not null,
  shop_name           text not null,
  initials            text,
  lat                 float8,
  lng                 float8,
  area                text,
  city                text,
  rating              numeric(2,1) not null default 0,
  review_count        integer not null default 0,
  completed_repairs   integer not null default 0,
  categories          text[] not null default '{}',
  service_charge_low  integer,
  service_charge_high integer,
  working_hours       text,
  available           boolean not null default true,
  verified            boolean not null default false,
  phone               text,
  whatsapp            text,
  about               text,
  years_experience    integer,
  services            jsonb not null default '[]'::jsonb
);
create index technicians_user_idx on public.technicians (user_id);

create table public.suppliers (
  id           text primary key default public.fm_id('sp'),
  user_id      uuid references auth.users(id) on delete set null,
  name         text not null,
  area         text,
  city         text,
  lat          float8,
  lng          float8,
  rating       numeric(2,1) not null default 0,
  review_count integer not null default 0,
  phone        text,
  verified     boolean not null default false,
  hours        text
);

create table public.parts (
  id              text primary key default public.fm_id('p'),
  supplier_id     text references public.suppliers(id) on delete cascade,
  name            text not null,
  category        text not null,
  quality         text not null default 'copy'
                  check (quality in ('original', 'oem_plus', 'copy', 'refurbished')),
  models          text[] not null default '{}',
  note            text,
  price           integer not null default 0,
  stock           integer not null default 0,
  in_stock        boolean not null default true,
  warranty_months integer not null default 0
);
create index parts_supplier_idx on public.parts (supplier_id);

create table public.requests (
  id                     text primary key default public.fm_id('req'),
  customer_id            uuid not null references auth.users(id) on delete cascade,
  customer_name          text not null default '',
  brand_id               text not null,
  model_id               text not null,
  problem_id             text not null,
  brand_name             text,
  model_name             text,
  problem_name           text,
  category               text,
  notes                  text,
  photos                 text[] not null default '{}',
  area                   text,
  lat                    float8,
  lng                    float8,
  preferred_time         text,
  budget_low             integer,
  budget_high            integer,
  estimate_low           integer,
  estimate_high          integer,
  status                 text not null default 'open'
                         check (status in ('open', 'quoted', 'in_progress', 'completed', 'cancelled')),
  assigned_technician_id text references public.technicians(id) on delete set null,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create index requests_customer_idx on public.requests (customer_id);
create index requests_status_idx   on public.requests (status);

create table public.quotations (
  id              text primary key default public.fm_id('q'),
  request_id      text not null references public.requests(id) on delete cascade,
  technician_id   text not null references public.technicians(id) on delete cascade,
  technician_name text,
  price_low       integer not null check (price_low > 0),
  price_high      integer not null check (price_high >= price_low),
  time_estimate   text,
  parts_needed    text,
  available       text,
  note            text,
  status          text not null default 'pending'
                  check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  created_at      timestamptz not null default now(),
  unique (request_id, technician_id)
);
create index quotations_request_idx on public.quotations (request_id);

create table public.reviews (
  id                 text primary key default public.fm_id('r'),
  technician_id      text not null references public.technicians(id) on delete cascade,
  author_id          uuid references auth.users(id) on delete set null,
  author_name        text not null default 'Customer',
  request_id         text,
  rating             integer not null check (rating between 1 and 5),
  repair_quality     integer check (repair_quality between 1 and 5),
  service_quality    integer check (service_quality between 1 and 5),
  price_satisfaction integer check (price_satisfaction between 1 and 5),
  time_taken         integer check (time_taken between 1 and 5),
  text               text not null,
  date               date not null default current_date,
  verified           boolean not null default false,
  hidden             boolean not null default false
);
create index reviews_technician_idx on public.reviews (technician_id);

create table public.messages (
  id            text primary key default public.fm_id('m'),
  thread_id     text not null default '',
  request_id    text,
  customer_id   uuid not null references auth.users(id) on delete cascade,
  customer_name text,
  technician_id text not null references public.technicians(id) on delete cascade,
  sender_id     uuid,
  sender_role   text not null check (sender_role in ('customer', 'technician')),
  text          text not null check (length(trim(text)) > 0),
  created_at    timestamptz not null default now(),
  read          boolean not null default false
);
create index messages_thread_idx on public.messages (thread_id);

create table public.notifications (
  id         text primary key default public.fm_id('n'),
  user_id    uuid not null references auth.users(id) on delete cascade,
  type       text not null,
  title      text not null,
  body       text,
  link       text,
  read       boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.favorites (
  id         text primary key default public.fm_id('f'),
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null check (kind in ('technician', 'part')),
  target_id  text not null,
  created_at timestamptz not null default now(),
  unique (user_id, kind, target_id)
);

create table public.reports (
  id           text primary key default public.fm_id('rep'),
  subject      text not null,
  subject_type text not null,
  reported_by  text,
  reason       text,
  date         date not null default current_date,
  resolved     boolean not null default false
);

-- ------------------------------------------------- who-is-asking helpers
-- SECURITY DEFINER so policies can look across tables without recursing.
create or replace function public.fm_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'admin' and not blocked)
$$;

create or replace function public.fm_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and not blocked
$$;

create or replace function public.fm_tech_id() returns text
language sql stable security definer set search_path = public as $$
  select technician_id from public.profiles where id = auth.uid() and not blocked
$$;

create or replace function public.fm_supplier_id() returns text
language sql stable security definer set search_path = public as $$
  select supplier_id from public.profiles where id = auth.uid() and not blocked
$$;

create or replace function public.fm_tech_quoted(p_request text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.quotations
                 where request_id = p_request and technician_id = public.fm_tech_id())
$$;

create or replace function public.fm_owns_request(p_request text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.requests
                 where id = p_request and customer_id = auth.uid())
$$;

-- Jobs a technician has finished through FixMate (visible to everyone).
create or replace function public.fm_tech_completed_count(p_tech text) returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::integer from public.requests
  where assigned_technician_id = p_tech and status = 'completed'
$$;

-- ------------------------------------------------------- new sign-ups
-- Every auth user gets a profile. Technician and supplier sign-ups also get
-- their shop row. The role can only be 'admin' (or a seeded shop linked) when
-- it comes from app_metadata, which only the service key can write.
create or replace function public.fm_handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  meta    jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  appmeta jsonb := coalesce(new.raw_app_meta_data, '{}'::jsonb);
  v_role  text;
  v_name  text;
  v_area  text;
  v_tech  text;
  v_sup   text;
  v_lat   float8;
  v_lng   float8;
  v_cats  text[];
  v_shop  text;
begin
  v_name := coalesce(nullif(trim(meta->>'name'), ''), split_part(new.email, '@', 1));
  v_area := coalesce(nullif(meta->>'area', ''), 'Colombo 06 - Wellawatte');
  v_role := coalesce(
    nullif(appmeta->>'role', ''),
    case when meta->>'role' in ('technician', 'supplier') then meta->>'role' else 'customer' end
  );
  v_lat := case when meta->>'lat' ~ '^-?[0-9]+(\.[0-9]+)?$' then (meta->>'lat')::float8 else 6.8742 end;
  v_lng := case when meta->>'lng' ~ '^-?[0-9]+(\.[0-9]+)?$' then (meta->>'lng')::float8 else 79.8614 end;
  v_shop := nullif(trim(meta->>'shop_name'), '');

  if v_role = 'technician' then
    v_tech := nullif(appmeta->>'technician_id', '');
    if v_tech is not null and exists (select 1 from public.technicians where id = v_tech) then
      update public.technicians set user_id = new.id where id = v_tech;
    else
      v_tech := public.fm_id('t');
      v_cats := case when jsonb_typeof(meta->'categories') = 'array'
                     then array(select jsonb_array_elements_text(meta->'categories'))
                     else '{}'::text[] end;
      insert into public.technicians (
        id, user_id, name, shop_name, initials, lat, lng, area, city, categories,
        service_charge_low, service_charge_high, working_hours, phone, whatsapp, about,
        years_experience
      ) values (
        v_tech, new.id, v_name, coalesce(v_shop, v_name || '''s Repairs'),
        upper(left(regexp_replace(v_name, '(\S)\S*\s*', '\1', 'g'), 2)),
        v_lat, v_lng, v_area, split_part(v_area, ' - ', 1), v_cats,
        1000, 5000,
        coalesce(nullif(meta->>'working_hours', ''), 'Mon-Sat, 9.00 AM - 6.00 PM'),
        meta->>'phone', meta->>'phone', coalesce(meta->>'about', ''),
        coalesce(nullif(meta->>'years_experience', '')::integer, 1)
      );
    end if;
  elsif v_role = 'supplier' then
    v_sup := nullif(appmeta->>'supplier_id', '');
    if v_sup is not null and exists (select 1 from public.suppliers where id = v_sup) then
      update public.suppliers set user_id = new.id where id = v_sup;
    else
      v_sup := public.fm_id('sp');
      insert into public.suppliers (id, user_id, name, area, city, lat, lng, phone, hours)
      values (
        v_sup, new.id, coalesce(v_shop, v_name), v_area, split_part(v_area, ' - ', 1),
        v_lat, v_lng, meta->>'phone',
        coalesce(nullif(meta->>'working_hours', ''), 'Mon-Sat, 9.00 AM - 6.00 PM')
      );
    end if;
  end if;

  insert into public.profiles (id, name, email, phone, role, area, technician_id, supplier_id)
  values (new.id, v_name, coalesce(new.email, ''), meta->>'phone', v_role, v_area, v_tech, v_sup);

  return new;
end $$;

create trigger fm_on_auth_user_created
  after insert on auth.users
  for each row execute function public.fm_handle_new_user();

-- --------------------------------------------------- column guards
-- Row level security decides which ROWS you may change, not which COLUMNS.
-- These triggers stop people promoting themselves or faking ratings.
-- They do not apply to the service key / SQL editor (no signed-in user) nor
-- to FixMate's own trigger functions (they raise the fixmate.bypass flag).
create or replace function public.fm_guard_skip() returns boolean
language sql stable as $$
  select auth.uid() is null
      or coalesce(current_setting('fixmate.bypass', true), '') = '1'
      or public.fm_is_admin()
$$;

create or replace function public.fm_guard_profiles() returns trigger
language plpgsql as $$
begin
  if public.fm_guard_skip() then return new; end if;
  if new.id is distinct from old.id or new.role is distinct from old.role
     or new.blocked is distinct from old.blocked or new.email is distinct from old.email
     or new.technician_id is distinct from old.technician_id
     or new.supplier_id is distinct from old.supplier_id then
    raise exception 'You cannot change that part of your account' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger fm_guard_profiles before update on public.profiles
  for each row execute function public.fm_guard_profiles();

create or replace function public.fm_guard_technicians() returns trigger
language plpgsql as $$
begin
  if public.fm_guard_skip() then return new; end if;
  if new.id is distinct from old.id or new.user_id is distinct from old.user_id
     or new.verified is distinct from old.verified or new.rating is distinct from old.rating
     or new.review_count is distinct from old.review_count
     or new.completed_repairs is distinct from old.completed_repairs then
    raise exception 'Only FixMate can change verification, ratings and repair counts' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger fm_guard_technicians before update on public.technicians
  for each row execute function public.fm_guard_technicians();

create or replace function public.fm_guard_suppliers() returns trigger
language plpgsql as $$
begin
  if public.fm_guard_skip() then return new; end if;
  if new.id is distinct from old.id or new.user_id is distinct from old.user_id
     or new.verified is distinct from old.verified or new.rating is distinct from old.rating
     or new.review_count is distinct from old.review_count then
    raise exception 'Only FixMate can change verification and ratings' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger fm_guard_suppliers before update on public.suppliers
  for each row execute function public.fm_guard_suppliers();

create or replace function public.fm_guard_requests() returns trigger
language plpgsql as $$
declare actor uuid := auth.uid();
begin
  if public.fm_guard_skip() then
    new.updated_at := now();
    return new;
  end if;

  if new.id is distinct from old.id
     or new.customer_id is distinct from old.customer_id
     or new.customer_name is distinct from old.customer_name
     or new.assigned_technician_id is distinct from old.assigned_technician_id
     or new.estimate_low is distinct from old.estimate_low
     or new.estimate_high is distinct from old.estimate_high
     or new.problem_id is distinct from old.problem_id
     or new.model_id is distinct from old.model_id then
    raise exception 'You cannot change that part of a repair request' using errcode = '42501';
  end if;

  if actor is distinct from old.customer_id and (
       new.notes is distinct from old.notes
    or new.preferred_time is distinct from old.preferred_time
    or new.budget_low is distinct from old.budget_low
    or new.budget_high is distinct from old.budget_high) then
    raise exception 'Only the customer can edit these details' using errcode = '42501';
  end if;

  if new.status is distinct from old.status then
    if actor = old.customer_id then
      if new.status not in ('open', 'cancelled', 'completed') then
        raise exception 'You cannot set that status' using errcode = '42501';
      end if;
    elsif old.assigned_technician_id is not null
          and old.assigned_technician_id = public.fm_tech_id() then
      if new.status not in ('in_progress', 'completed', 'open') then
        raise exception 'You cannot set that status' using errcode = '42501';
      end if;
    else
      raise exception 'You cannot change the status of this request' using errcode = '42501';
    end if;
  end if;

  new.updated_at := now();
  return new;
end $$;
create trigger fm_guard_requests before update on public.requests
  for each row execute function public.fm_guard_requests();

-- ------------------------------------------- business-rule triggers
-- requests: stamp the customer, then tell nearby technicians
create or replace function public.fm_request_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    new.customer_id := auth.uid();
    new.customer_name := coalesce((select name from public.profiles where id = auth.uid()), new.customer_name);
    new.status := 'open';
    new.assigned_technician_id := null;
    new.created_at := now();
    new.updated_at := now();
  end if;
  return new;
end $$;
create trigger fm_request_before_insert before insert on public.requests
  for each row execute function public.fm_request_before_insert();

create or replace function public.fm_request_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'open' then
    insert into public.notifications (user_id, type, title, body, link)
    select t.user_id, 'request', 'New repair request nearby',
           coalesce(new.model_name, 'A phone') || ' - ' || lower(coalesce(new.problem_name, 'repair'))
             || ' in ' || coalesce(new.area, 'your area') || '.',
           '/technician/leads'
    from public.technicians t
    where t.user_id is not null and t.available
      and new.category is not null and new.category = any (t.categories)
      and public.fm_distance_km(new.lat, new.lng, t.lat, t.lng) <= 15
    order by public.fm_distance_km(new.lat, new.lng, t.lat, t.lng)
    limit 8;
  end if;
  return new;
end $$;
create trigger fm_request_after_insert after insert on public.requests
  for each row execute function public.fm_request_after_insert();

-- requests: status changes notify the other side and count finished jobs
create or replace function public.fm_request_after_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  actor   uuid := auth.uid();
  v_prev  text := coalesce(current_setting('fixmate.bypass', true), '');
  v_user  uuid;
  v_shop  text;
begin
  if new.status is distinct from old.status then
    if new.assigned_technician_id is not null then
      select user_id, shop_name into v_user, v_shop
      from public.technicians where id = new.assigned_technician_id;
    end if;

    if new.status = 'completed' then
      if new.assigned_technician_id is not null then
        perform set_config('fixmate.bypass', '1', true);
        update public.technicians set completed_repairs = completed_repairs + 1
        where id = new.assigned_technician_id;
        perform set_config('fixmate.bypass', v_prev, true);
      end if;
      if actor is distinct from new.customer_id then
        insert into public.notifications (user_id, type, title, body, link)
        values (new.customer_id, 'status', 'Repair marked complete',
                'Leave a review to help other customers choose.', '/requests/' || new.id);
      elsif v_user is not null then
        insert into public.notifications (user_id, type, title, body, link)
        values (v_user, 'status', 'Job marked complete',
                coalesce(new.customer_name, 'The customer') || ' marked the repair complete.', '/technician/jobs');
      end if;
    elsif new.status = 'in_progress' and actor is distinct from new.customer_id then
      insert into public.notifications (user_id, type, title, body, link)
      values (new.customer_id, 'status', 'Repair in progress',
              coalesce(v_shop, 'Your technician') || ' has started work.', '/requests/' || new.id);
    elsif new.status = 'cancelled' and v_user is not null then
      insert into public.notifications (user_id, type, title, body, link)
      values (v_user, 'status', 'Request cancelled',
              coalesce(new.customer_name, 'The customer') || ' cancelled the repair request.', '/technician/jobs');
    end if;
  end if;
  return new;
end $$;
create trigger fm_request_after_update after update on public.requests
  for each row execute function public.fm_request_after_update();

-- quotations: validate, then move the request to "quoted" and tell the customer
create or replace function public.fm_quotation_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.requests%rowtype;
begin
  select * into r from public.requests where id = new.request_id;
  if not found then
    raise exception 'Repair request not found' using errcode = 'P0002';
  end if;
  if auth.uid() is not null then
    if r.status not in ('open', 'quoted') then
      raise exception 'This request is no longer accepting quotations';
    end if;
    new.status := 'pending';
    new.created_at := now();
  end if;
  new.technician_name := coalesce(
    (select shop_name from public.technicians where id = new.technician_id), new.technician_name);
  return new;
end $$;
create trigger fm_quotation_before_insert before insert on public.quotations
  for each row execute function public.fm_quotation_before_insert();

create or replace function public.fm_quotation_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r      public.requests%rowtype;
  v_prev text := coalesce(current_setting('fixmate.bypass', true), '');
begin
  select * into r from public.requests where id = new.request_id;
  if r.status = 'open' and new.status = 'pending' then
    perform set_config('fixmate.bypass', '1', true);
    update public.requests set status = 'quoted', updated_at = now() where id = r.id;
    perform set_config('fixmate.bypass', v_prev, true);
  end if;
  if new.status = 'pending' then
    insert into public.notifications (user_id, type, title, body, link)
    values (r.customer_id, 'quotation', 'New quotation from ' || coalesce(new.technician_name, 'a technician'),
            'LKR ' || to_char(new.price_low, 'FM999,999,999') || ' - ' || to_char(new.price_high, 'FM999,999,999')
              || ' for your ' || coalesce(r.model_name, 'phone') || '.',
            '/requests/' || r.id);
  end if;
  return new;
end $$;
create trigger fm_quotation_after_insert after insert on public.quotations
  for each row execute function public.fm_quotation_after_insert();

-- accept / decline / withdraw a quotation in one safe step
create or replace function public.fm_respond_quotation(p_id text, p_action text) returns void
language plpgsql security definer set search_path = public as $$
declare
  uid    uuid := auth.uid();
  q      public.quotations%rowtype;
  r      public.requests%rowtype;
  t      public.technicians%rowtype;
  v_prev text := coalesce(current_setting('fixmate.bypass', true), '');
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '28000';
  end if;
  select * into q from public.quotations where id = p_id;
  if not found then
    raise exception 'Quotation not found' using errcode = 'P0002';
  end if;
  select * into r from public.requests where id = q.request_id;

  if p_action in ('accept', 'decline') then
    if r.customer_id is distinct from uid then
      raise exception 'Only the customer can do that' using errcode = '42501';
    end if;
    if p_action = 'accept' then
      if r.status not in ('open', 'quoted') then
        raise exception 'This request already has a technician';
      end if;
      perform set_config('fixmate.bypass', '1', true);
      insert into public.notifications (user_id, type, title, body, link)
      select t2.user_id, 'quotation', 'Quotation not selected',
             'The customer chose another technician for request ' || r.id || '.', '/technician/quotations'
      from public.quotations q2
      join public.technicians t2 on t2.id = q2.technician_id
      where q2.request_id = r.id and q2.id <> q.id and t2.user_id is not null
        and q2.status = 'pending';
      update public.quotations set status = 'accepted' where id = q.id;
      update public.quotations set status = 'declined'
        where request_id = r.id and id <> q.id and status = 'pending';
      update public.requests
        set status = 'in_progress', assigned_technician_id = q.technician_id, updated_at = now()
        where id = r.id;
      select * into t from public.technicians where id = q.technician_id;
      if t.user_id is not null then
        insert into public.notifications (user_id, type, title, body, link)
        values (t.user_id, 'quotation', 'Your quotation was accepted',
                coalesce(r.customer_name, 'The customer') || ' accepted your quote. Contact them to arrange the repair.',
                '/technician/jobs');
      end if;
      perform set_config('fixmate.bypass', v_prev, true);
    else
      update public.quotations set status = 'declined' where id = q.id;
    end if;
  elsif p_action = 'withdraw' then
    if q.technician_id is distinct from public.fm_tech_id() then
      raise exception 'Only the technician who sent it can withdraw it' using errcode = '42501';
    end if;
    update public.quotations set status = 'withdrawn' where id = q.id and status = 'pending';
  else
    raise exception 'Unknown action';
  end if;
end $$;

-- reviews: stamp the author, keep the technician's rating in step
create or replace function public.fm_recompute_rating(p_tech text) returns void
language plpgsql security definer set search_path = public as $$
declare
  c      integer;
  a      numeric;
  v_prev text := coalesce(current_setting('fixmate.bypass', true), '');
begin
  select count(*), coalesce(avg(rating), 0) into c, a
  from public.reviews where technician_id = p_tech and not hidden;
  perform set_config('fixmate.bypass', '1', true);
  update public.technicians set rating = round(a, 1), review_count = c where id = p_tech;
  perform set_config('fixmate.bypass', v_prev, true);
end $$;

create or replace function public.fm_review_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    new.author_id := auth.uid();
    new.author_name := coalesce((select name from public.profiles where id = auth.uid()), 'Customer');
    new.date := current_date;
    new.hidden := false;
    new.verified := new.request_id is not null and exists (
      select 1 from public.requests
      where id = new.request_id and customer_id = auth.uid()
        and assigned_technician_id = new.technician_id);
    new.repair_quality := coalesce(new.repair_quality, new.rating);
    new.service_quality := coalesce(new.service_quality, new.rating);
    new.price_satisfaction := coalesce(new.price_satisfaction, new.rating);
    new.time_taken := coalesce(new.time_taken, new.rating);
  end if;
  return new;
end $$;
create trigger fm_review_before_insert before insert on public.reviews
  for each row execute function public.fm_review_before_insert();

create or replace function public.fm_review_after_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  if tg_op = 'DELETE' then
    perform public.fm_recompute_rating(old.technician_id);
    return old;
  end if;
  perform public.fm_recompute_rating(new.technician_id);
  if tg_op = 'INSERT' and not new.hidden then
    select user_id into v_user from public.technicians where id = new.technician_id;
    if v_user is not null then
      insert into public.notifications (user_id, type, title, body, link)
      values (v_user, 'review', 'New ' || new.rating || '-star review', left(new.text, 90), '/technician/reviews');
    end if;
  end if;
  return new;
end $$;
create trigger fm_review_after_change after insert or update of hidden, rating or delete on public.reviews
  for each row execute function public.fm_review_after_change();

-- messages: one thread per customer + technician + request
create or replace function public.fm_message_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.thread_id := case
    when new.request_id is not null then new.request_id || ':' || new.technician_id
    else 'direct-' || new.customer_id::text || ':' || new.technician_id end;
  new.customer_name := coalesce(
    (select name from public.profiles where id = new.customer_id), new.customer_name);
  if auth.uid() is not null then
    new.sender_id := auth.uid();
    new.sender_role := case when auth.uid() = new.customer_id then 'customer' else 'technician' end;
    new.read := false;
    new.created_at := now();
  end if;
  return new;
end $$;
create trigger fm_message_before_insert before insert on public.messages
  for each row execute function public.fm_message_before_insert();

create or replace function public.fm_message_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid;
  v_shop text;
begin
  select user_id, shop_name into v_user, v_shop from public.technicians where id = new.technician_id;
  if new.sender_role = 'technician' then
    insert into public.notifications (user_id, type, title, body, link)
    values (new.customer_id, 'message', coalesce(v_shop, 'Your technician') || ' replied',
            left(new.text, 90), '/messages');
  elsif v_user is not null then
    insert into public.notifications (user_id, type, title, body, link)
    values (v_user, 'message', 'New message from ' || coalesce(new.customer_name, 'a customer'),
            left(new.text, 90), '/messages');
  end if;
  return new;
end $$;
create trigger fm_message_after_insert after insert on public.messages
  for each row execute function public.fm_message_after_insert();

create or replace function public.fm_mark_thread_read(p_thread text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.messages where thread_id = p_thread and customer_id = auth.uid()) then
    update public.messages set read = true
    where thread_id = p_thread and sender_role = 'technician' and not read;
  elsif exists (select 1 from public.messages
                where thread_id = p_thread and technician_id = public.fm_tech_id()) then
    update public.messages set read = true
    where thread_id = p_thread and sender_role = 'customer' and not read;
  end if;
end $$;

-- --------------------------------------------------- row level security
alter table public.profiles      enable row level security;
alter table public.technicians   enable row level security;
alter table public.suppliers     enable row level security;
alter table public.parts         enable row level security;
alter table public.requests      enable row level security;
alter table public.quotations    enable row level security;
alter table public.reviews       enable row level security;
alter table public.messages      enable row level security;
alter table public.notifications enable row level security;
alter table public.favorites     enable row level security;
alter table public.reports       enable row level security;

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.fm_is_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.fm_is_admin())
  with check (id = auth.uid() or public.fm_is_admin());

-- technicians and suppliers are a public directory
create policy technicians_select on public.technicians for select to anon, authenticated using (true);
create policy technicians_update on public.technicians for update to authenticated
  using (user_id = auth.uid() or public.fm_is_admin())
  with check (user_id = auth.uid() or public.fm_is_admin());
create policy technicians_admin_delete on public.technicians for delete to authenticated
  using (public.fm_is_admin());

create policy suppliers_select on public.suppliers for select to anon, authenticated using (true);
create policy suppliers_update on public.suppliers for update to authenticated
  using (user_id = auth.uid() or public.fm_is_admin())
  with check (user_id = auth.uid() or public.fm_is_admin());

-- parts: anyone browses, suppliers manage their own stock
create policy parts_select on public.parts for select to anon, authenticated using (true);
create policy parts_insert on public.parts for insert to authenticated
  with check (supplier_id = public.fm_supplier_id() or public.fm_is_admin());
create policy parts_update on public.parts for update to authenticated
  using (supplier_id = public.fm_supplier_id() or public.fm_is_admin())
  with check (supplier_id = public.fm_supplier_id() or public.fm_is_admin());
create policy parts_delete on public.parts for delete to authenticated
  using (supplier_id = public.fm_supplier_id() or public.fm_is_admin());

-- requests: the customer, technicians who can bid, the assigned technician
create policy requests_select on public.requests for select to authenticated using (
  customer_id = auth.uid()
  or public.fm_is_admin()
  or (public.fm_role() = 'technician' and (
        status in ('open', 'quoted')
        or assigned_technician_id = public.fm_tech_id()
        or public.fm_tech_quoted(id)))
);
create policy requests_insert on public.requests for insert to authenticated
  with check (customer_id = auth.uid() and public.fm_role() = 'customer');
create policy requests_update on public.requests for update to authenticated
  using (customer_id = auth.uid() or assigned_technician_id = public.fm_tech_id() or public.fm_is_admin())
  with check (customer_id = auth.uid() or assigned_technician_id = public.fm_tech_id() or public.fm_is_admin());
create policy requests_delete on public.requests for delete to authenticated
  using (public.fm_is_admin());

-- quotations: written by technicians; accepted/declined through fm_respond_quotation
create policy quotations_select on public.quotations for select to authenticated using (
  technician_id = public.fm_tech_id() or public.fm_owns_request(request_id) or public.fm_is_admin());
create policy quotations_insert on public.quotations for insert to authenticated
  with check (technician_id = public.fm_tech_id() and public.fm_role() = 'technician');
create policy quotations_admin_all on public.quotations for delete to authenticated
  using (public.fm_is_admin());

-- reviews
create policy reviews_select on public.reviews for select to anon, authenticated
  using (not hidden or public.fm_is_admin());
create policy reviews_insert on public.reviews for insert to authenticated
  with check (public.fm_role() = 'customer');
create policy reviews_admin_update on public.reviews for update to authenticated
  using (public.fm_is_admin()) with check (public.fm_is_admin());
create policy reviews_admin_delete on public.reviews for delete to authenticated
  using (public.fm_is_admin());

-- messages
create policy messages_select on public.messages for select to authenticated using (
  customer_id = auth.uid() or technician_id = public.fm_tech_id() or public.fm_is_admin());
create policy messages_insert on public.messages for insert to authenticated
  with check (customer_id = auth.uid() or technician_id = public.fm_tech_id());

-- notifications and favourites belong to one person
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_delete on public.notifications for delete to authenticated
  using (user_id = auth.uid());

create policy favorites_all on public.favorites for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- reports are for admins
create policy reports_admin on public.reports for all to authenticated
  using (public.fm_is_admin()) with check (public.fm_is_admin());

-- ------------------------------------------------------ photo storage
insert into storage.buckets (id, name, public)
values ('request-photos', 'request-photos', true)
on conflict (id) do nothing;

drop policy if exists fm_photos_read on storage.objects;
create policy fm_photos_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'request-photos');
drop policy if exists fm_photos_upload on storage.objects;
create policy fm_photos_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'request-photos');

-- ------------------------------------------------------------- realtime
-- This is what makes the web app and the mobile app update each other live.
do $$
declare t text;
begin
  foreach t in array array['requests', 'quotations', 'messages', 'notifications',
                           'technicians', 'reviews', 'parts', 'suppliers']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
