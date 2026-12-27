-- Isolated migration for a NEW AutoPulse Supabase project; do not run against other apps.
create table public.profiles (id uuid primary key references auth.users(id) on delete cascade, display_name text,created_at timestamptz default now(),updated_at timestamptz default now());
create table public.vehicles (id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade, name text not null, brand text not null, model text not null, year int check(year between 1900 and 2100),fuel text not null,type text not null,odometer int not null check(odometer>=0),interval_km int check(interval_km>0),interval_months int check(interval_months>0),registration text,created_at timestamptz default now(),updated_at timestamptz default now(),unique(id,user_id));
alter table public.profiles enable row level security;
alter table public.vehicles enable row level security;
create policy profile_owner on public.profiles for all to authenticated using (id=(select auth.uid())) with check(id=(select auth.uid()));
create policy vehicle_owner on public.vehicles for all to authenticated using (user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create index vehicles_owner on public.vehicles(user_id);
grant select,insert,update,delete on public.profiles,public.vehicles to authenticated;
-- Flexible observation schema; vehicle/owner composite FK prevents cross-user association.
do $$
declare tab text;
begin
foreach tab in array array['vehicle_specifications','service_records','service_items','maintenance_predictions','fuel_logs','expense_records','engine_audio_uploads','engine_audio_predictions','dashboard_image_uploads','warning_light_predictions','tyre_inspections','vehicle_valuations','service_cost_estimates','obd_sessions','obd_sensor_readings','diagnostic_trouble_codes','invoices','invoice_items','maintenance_schedules','reminders','notifications','health_score_history','prediction_feedback']
loop
execute format('create table public.%I (id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,vehicle_id uuid not null,record_date date default current_date,payload jsonb not null default ''{}'',created_at timestamptz default now(),updated_at timestamptz default now(), foreign key(vehicle_id,user_id) references public.vehicles(id,user_id) on delete cascade)',tab);
execute format('alter table public.%I enable row level security',tab);
execute format('create policy owner_access on public.%I for all to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()))',tab);
execute format('create index on public.%I(user_id,vehicle_id,record_date)',tab);
execute format('grant select,insert,update,delete on public.%I to authenticated',tab);
end loop;
end $$;
create table public.user_preferences (user_id uuid primary key references auth.users(id) on delete cascade,settings jsonb not null default '{}');
alter table public.user_preferences enable row level security;
create policy prefs_owner on public.user_preferences for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
grant select,insert,update,delete on public.user_preferences to authenticated;
create table public.model_versions(id uuid primary key default gen_random_uuid(),name text not null,version text not null,metadata jsonb not null default '{}',created_at timestamptz default now());
create table public.model_evaluation_metrics(id uuid primary key default gen_random_uuid(),model_version_id uuid references public.model_versions(id),metrics jsonb not null,created_at timestamptz default now());
create table public.audit_logs(id uuid primary key default gen_random_uuid(),user_id uuid references auth.users(id) on delete set null,event text not null,created_at timestamptz default now());
alter table public.model_versions enable row level security;
alter table public.model_evaluation_metrics enable row level security;
alter table public.audit_logs enable row level security;
-- Model and audit tables deliberately deny authenticated writes/reads until administrative policies are designed.
insert into storage.buckets(id,name,public,file_size_limit) values('vehicle-private','vehicle-private',false,20971520) on conflict(id) do nothing;
create policy autopulse_private_read on storage.objects for select to authenticated using(bucket_id='vehicle-private' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy autopulse_private_insert on storage.objects for insert to authenticated with check(bucket_id='vehicle-private' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy autopulse_private_delete on storage.objects for delete to authenticated using(bucket_id='vehicle-private' and (storage.foldername(name))[1]=(select auth.uid())::text);
