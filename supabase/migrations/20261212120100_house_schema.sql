create table public.houses (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms (id) on delete restrict,
  name text not null check (
    name = btrim(name) and char_length(name) between 1 and 40
  ),
  normalized_name text generated always as (lower(name)) stored,
  planned_capacity integer check (planned_capacity is null or planned_capacity > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint houses_farm_normalized_name_key unique (farm_id, normalized_name)
);

create index houses_farm_created_idx on public.houses (farm_id, created_at);

create function public.validate_house_farm()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  farm_archived_at timestamptz;
begin
  select farm.archived_at
    into farm_archived_at
      from public.farms as farm
      where farm.id = new.farm_id
      for share;

  if farm_archived_at is not null then
    raise exception 'Cannot add a house to an archived farm.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger houses_active_farm_check
before insert on public.houses
for each row execute function public.validate_house_farm();

create trigger houses_set_updated_at
before update on public.houses
for each row execute function public.set_updated_at();

create function public.validate_house_archive_state()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.archived_at is not null and (
    new.name is distinct from old.name
    or new.planned_capacity is distinct from old.planned_capacity
  ) then
    raise exception 'Archived houses are read-only.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger houses_archive_state_check
before update on public.houses
for each row execute function public.validate_house_archive_state();

alter table public.houses enable row level security;

create policy houses_owner_read
  on public.houses for select to authenticated
  using (exists (
    select 1
      from public.farms as farm
      where farm.id = houses.farm_id
        and farm.owner_user_id = (select auth.uid())
  ));
create policy houses_owner_insert
  on public.houses for insert to authenticated
  with check (exists (
    select 1
      from public.farms as farm
      where farm.id = houses.farm_id
        and farm.owner_user_id = (select auth.uid())
  ));
create policy houses_owner_update
  on public.houses for update to authenticated
  using (exists (
    select 1
      from public.farms as farm
      where farm.id = houses.farm_id
        and farm.owner_user_id = (select auth.uid())
        and farm.archived_at is null
  ))
  with check (exists (
    select 1
      from public.farms as farm
      where farm.id = houses.farm_id
        and farm.owner_user_id = (select auth.uid())
        and farm.archived_at is null
  ));

revoke all on public.houses from anon, authenticated;
grant select on public.houses to authenticated;
grant insert (farm_id, name, planned_capacity) on public.houses to authenticated;
grant update (name, planned_capacity, archived_at) on public.houses to authenticated;
revoke all on function public.validate_house_farm() from public;
revoke all on function public.validate_house_archive_state() from public;
