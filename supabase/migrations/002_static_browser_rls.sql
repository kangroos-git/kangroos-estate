-- Kangroos Estate Pvt Ltd — Static Hosting (GitHub Pages) Browser-Safe RLS, Triggers & RPCs
-- Run this in Supabase SQL Editor AFTER 001_schema.sql.

-- 0. Harden is_admin_user with explicit search_path
create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('admin', 'staff')
  );
$$;

-- 1. Automatic Profile Creation & Admin Notification on Signup
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_phone text;
  v_address text;
begin
  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, 'Customer'), '@', 1));
  v_phone := coalesce(new.raw_user_meta_data ->> 'phone', '');
  v_address := coalesce(new.raw_user_meta_data ->> 'address', '');

  insert into public.profiles (id, role, full_name, email, phone, address)
  values (new.id, 'customer', v_full_name, lower(coalesce(new.email, '')), v_phone, v_address)
  on conflict (id) do update
    set full_name = excluded.full_name,
        phone = case when excluded.phone <> '' then excluded.phone else public.profiles.phone end,
        address = case when excluded.address <> '' then excluded.address else public.profiles.address end;

  insert into public.notifications (recipient_role, title, body, entity_type, entity_id)
  values ('admin', 'New Customer Registered', v_full_name || case when v_phone <> '' then ' (' || v_phone || ')' else '' end || ' created an account.', 'customer', new.id);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 2. Prevent Non-Admin Role Escalation on Profiles
create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if auth.uid() is not null and not public.is_admin_user() then
      raise exception 'Only administrators can change user roles.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_profile_role_escalation on public.profiles;
create trigger trg_prevent_profile_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_role_escalation();

-- 3. Release Expired Temporary Holds (callable from browser before reads/writes)
create or replace function public.release_expired_reservations()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  with expired as (
    update public.reservations
    set status = 'expired'
    where status = 'active'
      and expires_at is not null
      and expires_at < now()
    returning plot_id
  )
  update public.plots p
  set status = 'available',
      updated_at = now()
  from expired e
  where p.id = e.plot_id
    and p.status = 'reserved';
end;
$$;

-- 4. Harden Atomic Booking RPC for Direct Browser Calls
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
set search_path = public
as $$
declare
  v_booking_id uuid;
  v_ref text;
  v_plot record;
  v_total_sqft numeric(12,2) := 0;
  v_total_dec numeric(10,2) := 0;
  v_total_amt bigint := 0;
  v_expires_at timestamptz;
  v_customer_id uuid;
  v_hold_hours int;
  v_locked_count int := 0;
begin
  if array_length(p_plot_ids, 1) is null or array_length(p_plot_ids, 1) = 0 then
    raise exception 'At least one plot must be selected.';
  end if;

  perform public.release_expired_reservations();

  v_customer_id := coalesce(auth.uid(), null);
  v_hold_hours := least(greatest(coalesce(p_hold_hours, 48), 0), 72);

  for v_plot in
    select * from public.plots
    where id = any(p_plot_ids) and project_id = p_project_id
    order by id
    for update
  loop
    v_locked_count := v_locked_count + 1;
    if v_plot.status <> 'available' then
      raise exception 'Plot % is no longer available (current status: %).', v_plot.display_code, v_plot.status;
    end if;

    v_total_sqft := v_total_sqft + v_plot.area_sqft;
    v_total_dec := v_total_dec + v_plot.area_decimal;
    v_total_amt := v_total_amt + v_plot.price_inr;
  end loop;

  if v_locked_count = 0 then
    raise exception 'No matching plots were found for this project.';
  end if;

  v_ref := 'KE-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  insert into public.booking_requests (
    reference_code, customer_id, project_id, customer_name, phone, email,
    preferred_contact_method, message, total_area_sqft, total_area_decimal,
    total_estimated_amount, status
  ) values (
    v_ref, v_customer_id, p_project_id, trim(p_customer_name), trim(p_phone), lower(trim(p_email)),
    coalesce(nullif(p_preferred_contact_method, ''), 'Phone Call'),
    coalesce(p_message, ''), v_total_sqft, v_total_dec,
    v_total_amt, 'pending'
  )
  returning id into v_booking_id;

  if v_hold_hours > 0 then
    v_expires_at := now() + make_interval(hours => v_hold_hours);
  end if;

  for v_plot in
    select * from public.plots where id = any(p_plot_ids) and project_id = p_project_id order by id
  loop
    insert into public.booking_request_plots (
      booking_request_id, plot_id, display_code, block_name, plot_number,
      area_sqft, area_decimal, snapshot_price
    ) values (
      v_booking_id, v_plot.id, v_plot.display_code, v_plot.block_name,
      v_plot.plot_number, v_plot.area_sqft, v_plot.area_decimal, v_plot.price_inr
    );

    if v_hold_hours > 0 then
      insert into public.reservations (plot_id, booking_request_id, customer_id, status, expires_at)
      values (v_plot.id, v_booking_id, v_customer_id, 'active', v_expires_at);

      update public.plots set status = 'reserved', updated_at = now() where id = v_plot.id;
    end if;
  end loop;

  insert into public.notifications (recipient_role, title, body, entity_type, entity_id)
  values ('admin', 'New Plot Booking Request ' || v_ref,
          trim(p_customer_name) || ' (' || trim(p_phone) || ') requested ' || v_locked_count || ' plot(s).',
          'booking', v_booking_id);

  insert into public.activity_logs (actor_id, actor_name, entity_type, entity_id, action, new_value)
  values (v_customer_id, trim(p_customer_name), 'booking_request', v_booking_id, 'created', 'pending');

  return jsonb_build_object(
    'booking_id', v_booking_id,
    'reference_code', v_ref,
    'status', 'pending'
  );
end;
$$;

-- 5. Public Enquiry & Callback RPCs (safe for anonymous visitors without exposing SELECT)
create or replace function public.submit_enquiry_public(
  p_project_id uuid default null,
  p_name text default '',
  p_phone text default '',
  p_email text default '',
  p_subject text default 'General enquiry',
  p_intent text default 'General enquiry',
  p_metadata jsonb default '{}'::jsonb,
  p_message text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_ref text;
  v_customer_id uuid;
begin
  if length(trim(coalesce(p_name, ''))) < 2 then
    raise exception 'Please enter your name.';
  end if;
  if length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 10 then
    raise exception 'Please enter a valid phone number.';
  end if;

  v_customer_id := auth.uid();
  v_ref := 'ENQ-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  insert into public.enquiries (
    reference_code, customer_id, project_id, name, phone, email,
    subject, intent, metadata, message, status
  ) values (
    v_ref, v_customer_id, p_project_id, trim(p_name), trim(p_phone), lower(trim(coalesce(p_email, ''))),
    coalesce(nullif(trim(p_subject), ''), 'General enquiry'),
    coalesce(nullif(trim(p_intent), ''), 'General enquiry'),
    coalesce(p_metadata, '{}'::jsonb),
    coalesce(trim(p_message), ''),
    'pending'
  )
  returning id into v_id;

  insert into public.notifications (recipient_role, title, body, entity_type, entity_id)
  values ('admin', 'New Enquiry ' || v_ref,
          trim(p_name) || ' (' || trim(p_phone) || ') — ' || coalesce(nullif(trim(p_subject), ''), 'General enquiry'),
          'enquiry', v_id);

  insert into public.activity_logs (actor_id, actor_name, entity_type, entity_id, action, new_value)
  values (v_customer_id, trim(p_name), 'enquiry', v_id, 'created', coalesce(nullif(trim(p_subject), ''), 'General enquiry'));

  return jsonb_build_object('id', v_id, 'reference_code', v_ref);
end;
$$;

create or replace function public.submit_callback_public(
  p_project_id uuid default null,
  p_plot_ids uuid[] default '{}',
  p_plot_codes text[] default '{}',
  p_name text default 'Callback Visitor',
  p_phone text default '',
  p_preferred_time text default 'Morning (10:00 AM – 1:00 PM)',
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_ref text;
  v_customer_id uuid;
begin
  if length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 10 then
    raise exception 'Please enter a valid 10-digit phone number.';
  end if;

  v_customer_id := auth.uid();
  v_ref := 'CB-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 5));

  insert into public.callback_requests (
    reference_code, customer_id, project_id, plot_ids, plot_codes,
    name, phone, preferred_time, notes, status
  ) values (
    v_ref, v_customer_id, p_project_id, coalesce(p_plot_ids, '{}'), coalesce(p_plot_codes, '{}'),
    coalesce(nullif(trim(p_name), ''), 'Callback Visitor'),
    trim(p_phone),
    coalesce(nullif(trim(p_preferred_time), ''), 'Morning (10:00 AM – 1:00 PM)'),
    coalesce(trim(p_notes), ''),
    'pending'
  )
  returning id into v_id;

  insert into public.notifications (recipient_role, title, body, entity_type, entity_id)
  values ('admin', 'Callback Request ' || v_ref,
          coalesce(nullif(trim(p_name), ''), 'Visitor') || ' (' || trim(p_phone) || ') requested a call at ' || coalesce(nullif(trim(p_preferred_time), ''), 'anytime') || '.',
          'callback', v_id);

  insert into public.activity_logs (actor_id, actor_name, entity_type, entity_id, action, new_value)
  values (v_customer_id, coalesce(nullif(trim(p_name), ''), 'Callback Visitor'), 'callback_request', v_id, 'created', 'pending');

  return jsonb_build_object('id', v_id, 'reference_code', v_ref);
end;
$$;

-- 6. Grant Schema, Table & RPC Privileges for Data API (RLS enforces row-level access)
grant usage on schema public to anon, authenticated;

grant select on public.projects, public.project_images, public.plot_layouts, public.plots to anon, authenticated;
grant insert, update, delete on public.projects, public.project_images, public.plot_layouts, public.plots to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.booking_requests, public.booking_request_plots, public.reservations to authenticated;
grant select, update on public.enquiries, public.callback_requests to authenticated;
grant select, insert, update, delete on public.notifications to authenticated;
grant select, insert on public.activity_logs to authenticated;

grant execute on function public.release_expired_reservations() to anon, authenticated;
grant execute on function public.submit_booking_request_atomic(uuid, uuid, text, text, text, text, text, uuid[], int) to anon, authenticated;
grant execute on function public.submit_enquiry_public(uuid, text, text, text, text, text, jsonb, text) to anon, authenticated;
grant execute on function public.submit_callback_public(uuid, uuid[], text[], text, text, text, text) to anon, authenticated;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
revoke all on function public.prevent_profile_role_escalation() from public, anon, authenticated;

-- 7. Additional RLS Policies for Browser-Based Admin & Customer Operations
drop policy if exists "Admins manage projects" on public.projects;
create policy "Admins manage projects" on public.projects
  for all using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Admins manage project images" on public.project_images;
create policy "Admins manage project images" on public.project_images
  for all using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Admins manage plot layouts" on public.plot_layouts;
create policy "Admins manage plot layouts" on public.plot_layouts
  for all using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Admins manage plots" on public.plots;
create policy "Admins manage plots" on public.plots
  for all using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Admins update bookings" on public.booking_requests;
create policy "Admins update bookings" on public.booking_requests
  for all using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Admins manage booking plots" on public.booking_request_plots;
create policy "Admins manage booking plots" on public.booking_request_plots
  for all using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Admins manage reservations" on public.reservations;
create policy "Admins manage reservations" on public.reservations
  for all using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Admins update enquiries" on public.enquiries;
create policy "Admins update enquiries" on public.enquiries
  for all using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Admins update callbacks" on public.callback_requests;
create policy "Admins update callbacks" on public.callback_requests
  for all using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Users mark own notifications read" on public.notifications;
create policy "Users mark own notifications read" on public.notifications
  for update using (
    recipient_id = auth.uid() or (recipient_role = 'admin' and public.is_admin_user())
  )
  with check (
    recipient_id = auth.uid() or (recipient_role = 'admin' and public.is_admin_user())
  );

drop policy if exists "Admins manage notifications" on public.notifications;
create policy "Admins manage notifications" on public.notifications
  for all using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Admins manage profiles" on public.profiles;
create policy "Admins manage profiles" on public.profiles
  for all using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
