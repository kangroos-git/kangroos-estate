-- Kangroos Estate Pvt Ltd — Complete PostgreSQL Schema for Supabase
-- Run this inside Supabase SQL Editor (or via `supabase db push`)

create extension if not exists "pgcrypto";

-- 1. Profiles (linked 1:1 to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer', 'admin', 'staff')),
  full_name text not null,
  email text not null unique,
  phone text not null default '',
  address text not null default '',
  created_at timestamptz not null default now()
);

-- 2. Projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tagline text not null default '',
  location text not null,
  latitude double precision,
  longitude double precision,
  total_area_label text not null default '',
  price_range_label text not null default '',
  description text not null default '',
  amenities jsonb not null default '[]'::jsonb,
  landmarks jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  is_demo boolean not null default false,
  cover_image_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Project Images
create table if not exists public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  image_url text not null,
  caption text not null default '',
  sort_order int not null default 0
);

-- 4. Visual Plot Layouts (CAD / SVG / GeoJSON layers)
create table if not exists public.plot_layouts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.projects(id) on delete cascade,
  title text not null,
  scale_label text not null default '1:1200',
  viewbox text not null default '0 0 1200 1650',
  background_image_url text,
  static_layers jsonb not null default '[]'::jsonb,
  version int not null default 1,
  updated_at timestamptz not null default now()
);

-- 5. Individual Plots
create table if not exists public.plots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  block_name text not null,
  plot_number text not null,
  display_code text not null,
  dimensions_ft text not null default '',
  dimensions_mm text not null default '',
  area_decimal numeric(8,2) not null default 5.00,
  area_sqft numeric(10,2) not null default 2178.00,
  plot_type text not null default 'Residential' check (plot_type in ('Residential', 'Corner', 'Commercial')),
  facing text not null default 'East',
  road_width_ft int not null default 20,
  price_inr bigint not null default 0,
  is_demo_price boolean not null default true,
  status text not null default 'available' check (status in ('available', 'sold', 'reserved', 'blocked')),
  geometry jsonb not null,
  notes text not null default '',
  updated_at timestamptz not null default now(),
  unique(project_id, display_code)
);

create index if not exists idx_plots_project_status on public.plots(project_id, status);
create index if not exists idx_plots_block on public.plots(project_id, block_name);

-- 6. Booking Requests
create table if not exists public.booking_requests (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  customer_id uuid references public.profiles(id) on delete set null,
  project_id uuid not null references public.projects(id) on delete cascade,
  customer_name text not null,
  phone text not null,
  email text not null,
  preferred_contact_method text not null default 'Phone Call' check (preferred_contact_method in ('Phone Call', 'WhatsApp', 'Email', 'Site Visit')),
  message text not null default '',
  total_area_sqft numeric(12,2) not null default 0,
  total_area_decimal numeric(10,2) not null default 0,
  total_estimated_amount bigint not null default 0,
  status text not null default 'pending' check (status in ('pending', 'under_review', 'contacted', 'negotiation', 'approved', 'confirmed', 'rejected', 'cancelled')),
  assigned_to text,
  follow_up_date date,
  internal_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_booking_requests_customer on public.booking_requests(customer_id);
create index if not exists idx_booking_requests_status on public.booking_requests(status);

-- 7. Booking Request Plots (Many-to-Many)
create table if not exists public.booking_request_plots (
  id uuid primary key default gen_random_uuid(),
  booking_request_id uuid not null references public.booking_requests(id) on delete cascade,
  plot_id uuid not null references public.plots(id) on delete cascade,
  display_code text not null,
  block_name text not null,
  plot_number text not null,
  area_sqft numeric(10,2) not null,
  area_decimal numeric(8,2) not null,
  snapshot_price bigint not null,
  unique(booking_request_id, plot_id)
);

-- 8. Concurrency-Safe Reservations
create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  plot_id uuid not null references public.plots(id) on delete cascade,
  booking_request_id uuid references public.booking_requests(id) on delete set null,
  customer_id uuid references public.profiles(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'expired', 'confirmed', 'released')),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- Guarantees only ONE active or confirmed reservation per plot at the database layer
create unique index if not exists idx_reservations_one_active_per_plot
  on public.reservations(plot_id)
  where status in ('active', 'confirmed');

-- 9. General & Service Enquiries
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  customer_id uuid references public.profiles(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  name text not null,
  phone text not null,
  email text not null,
  subject text not null,
  intent text not null default 'General enquiry',
  metadata jsonb not null default '{}'::jsonb,
  message text not null default '',
  status text not null default 'pending' check (status in ('pending', 'under_review', 'contacted', 'negotiation', 'approved', 'confirmed', 'rejected', 'cancelled')),
  assigned_to text,
  follow_up_date date,
  internal_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 10. Callback Requests
create table if not exists public.callback_requests (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  customer_id uuid references public.profiles(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  plot_ids uuid[] not null default '{}',
  plot_codes text[] not null default '{}',
  name text not null default 'Callback Visitor',
  phone text not null,
  preferred_time text not null,
  status text not null default 'pending' check (status in ('pending', 'completed', 'cancelled')),
  notes text not null default '',
  assigned_to text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 11. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid references public.profiles(id) on delete cascade,
  recipient_role text not null default 'admin' check (recipient_role in ('customer', 'admin', 'staff')),
  title text not null,
  body text not null,
  entity_type text not null,
  entity_id uuid not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 12. Immutable Audit / Activity Logs
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  old_value text,
  new_value text,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_images enable row level security;
alter table public.plot_layouts enable row level security;
alter table public.plots enable row level security;
alter table public.booking_requests enable row level security;
alter table public.booking_request_plots enable row level security;
alter table public.reservations enable row level security;
alter table public.enquiries enable row level security;
alter table public.callback_requests enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;

-- Helper function: Check if current user is admin/staff
create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'staff')
  );
$$;

-- RLS Policies
create policy "Public can view published projects" on public.projects
  for select using (status = 'published' or public.is_admin_user());

create policy "Public can view project images" on public.project_images
  for select using (true);

create policy "Public can view plot layouts" on public.plot_layouts
  for select using (true);

create policy "Public can view plots" on public.plots
  for select using (true);

create policy "Users view own profile or admins view all" on public.profiles
  for select using (id = auth.uid() or public.is_admin_user());

create policy "Users update own profile" on public.profiles
  for update using (id = auth.uid());

create policy "Customers view own bookings or admins view all" on public.booking_requests
  for select using (customer_id = auth.uid() or public.is_admin_user());

create policy "Customers view own booking plots" on public.booking_request_plots
  for select using (
    exists (
      select 1 from public.booking_requests br
      where br.id = booking_request_id and (br.customer_id = auth.uid() or public.is_admin_user())
    )
  );

create policy "Customers view own enquiries or admins view all" on public.enquiries
  for select using (customer_id = auth.uid() or public.is_admin_user());

create policy "Customers view own callbacks or admins view all" on public.callback_requests
  for select using (customer_id = auth.uid() or public.is_admin_user());

create policy "Users view own notifications or admin notifications" on public.notifications
  for select using (recipient_id = auth.uid() or (recipient_role = 'admin' and public.is_admin_user()));

create policy "Admins manage everything" on public.activity_logs
  for all using (public.is_admin_user());

-- Atomic Concurrency-Safe Booking & Reservation RPC
-- Uses SELECT ... FOR UPDATE NOWAIT/WAIT to prevent two simultaneous requests from holding the same plot.
create or replace function public.submit_booking_request_atomic(
  p_project_id uuid,
  p_customer_id uuid,
  p_customer_name text,
  p_phone text,
  p_email text,
  p_preferred_contact_method text,
  p_message text,
  p_plot_ids uuid[],
  p_hold_hours int default 48
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_booking_id uuid;
  v_ref text;
  v_plot record;
  v_total_sqft numeric(12,2) := 0;
  v_total_dec numeric(10,2) := 0;
  v_total_amt bigint := 0;
  v_expires_at timestamptz;
begin
  if array_length(p_plot_ids, 1) is null or array_length(p_plot_ids, 1) = 0 then
    raise exception 'At least one plot must be selected.';
  end if;

  -- Lock candidate plots in deterministic order to avoid deadlocks
  for v_plot in
    select * from public.plots
    where id = any(p_plot_ids) and project_id = p_project_id
    order by id
    for update
  loop
    if v_plot.status <> 'available' then
      raise exception 'Plot % is no longer available (current status: %).', v_plot.display_code, v_plot.status;
    end if;

    v_total_sqft := v_total_sqft + v_plot.area_sqft;
    v_total_dec := v_total_dec + v_plot.area_decimal;
    v_total_amt := v_total_amt + v_plot.price_inr;
  end loop;

  v_ref := 'KE-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  insert into public.booking_requests (
    reference_code, customer_id, project_id, customer_name, phone, email,
    preferred_contact_method, message, total_area_sqft, total_area_decimal,
    total_estimated_amount, status
  ) values (
    v_ref, p_customer_id, p_project_id, p_customer_name, p_phone, p_email,
    p_preferred_contact_method, p_message, v_total_sqft, v_total_dec,
    v_total_amt, 'pending'
  )
  returning id into v_booking_id;

  if p_hold_hours > 0 then
    v_expires_at := now() + make_interval(hours => p_hold_hours);
  end if;

  for v_plot in
    select * from public.plots where id = any(p_plot_ids) order by id
  loop
    insert into public.booking_request_plots (
      booking_request_id, plot_id, display_code, block_name, plot_number,
      area_sqft, area_decimal, snapshot_price
    ) values (
      v_booking_id, v_plot.id, v_plot.display_code, v_plot.block_name,
      v_plot.plot_number, v_plot.area_sqft, v_plot.area_decimal, v_plot.price_inr
    );

    if p_hold_hours > 0 then
      insert into public.reservations (plot_id, booking_request_id, customer_id, status, expires_at)
      values (v_plot.id, v_booking_id, p_customer_id, 'active', v_expires_at);

      update public.plots set status = 'reserved', updated_at = now() where id = v_plot.id;
    end if;
  end loop;

  insert into public.notifications (recipient_role, title, body, entity_type, entity_id)
  values ('admin', 'New Plot Booking Request ' || v_ref,
          p_customer_name || ' (' || p_phone || ') requested ' || array_length(p_plot_ids, 1) || ' plot(s).',
          'booking', v_booking_id);

  insert into public.activity_logs (actor_id, actor_name, entity_type, entity_id, action, new_value)
  values (p_customer_id, p_customer_name, 'booking_request', v_booking_id, 'created', 'pending');

  return jsonb_build_object(
    'booking_id', v_booking_id,
    'reference_code', v_ref,
    'status', 'pending'
  );
end;
$$;

-- Enable Supabase Realtime on plots & notifications
alter publication supabase_realtime add table public.plots;
alter publication supabase_realtime add table public.notifications;
