create table public.administrative_unit_datasets (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  source_version text not null,
  source_date date,
  imported_at timestamptz not null default now(),
  status text not null default 'active'
    check (status in ('active', 'retired')),
  unique (source, source_version)
);

create unique index administrative_unit_datasets_one_active_source_idx
  on public.administrative_unit_datasets (source)
  where status = 'active';

create table public.administrative_units (
  id uuid primary key default gen_random_uuid(),
  dataset_id uuid not null
    references public.administrative_unit_datasets (id) on delete restrict,
  code text not null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  level text not null check (
    level in ('district_city', 'subcounty_division', 'parish_ward', 'village_cell')
  ),
  parent_code text,
  status text not null default 'active' check (status in ('active', 'retired')),
  unique (dataset_id, code),
  foreign key (dataset_id, parent_code)
    references public.administrative_units (dataset_id, code) on delete restrict,
  check (
    (level = 'district_city' and parent_code is null)
    or (level <> 'district_city' and parent_code is not null)
  )
);

create index administrative_units_parent_idx
  on public.administrative_units (dataset_id, parent_code);

create function public.validate_administrative_unit_parent()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  parent_level text;
  expected_parent_level text;
begin
  if new.level = 'district_city' then
    return new;
  end if;

  select unit.level
    into parent_level
    from public.administrative_units as unit
    where unit.dataset_id = new.dataset_id
      and unit.code = new.parent_code;

  expected_parent_level := case new.level
    when 'subcounty_division' then 'district_city'
    when 'parish_ward' then 'subcounty_division'
    when 'village_cell' then 'parish_ward'
  end;
  if parent_level is distinct from expected_parent_level then
    raise exception 'Administrative-unit parent level is invalid.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger administrative_units_parent_level_check
before insert or update of dataset_id, level, parent_code
on public.administrative_units
for each row execute function public.validate_administrative_unit_parent();

create table public.farms (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null default auth.uid()
    references auth.users (id) on delete restrict,
  name text not null check (
    name = btrim(name) and char_length(name) between 2 and 80
  ),
  description text not null default ''
    check (char_length(description) <= 500),
  location_dataset_id uuid not null
    references public.administrative_unit_datasets (id) on delete restrict,
  district_code text not null,
  subcounty_code text,
  parish_code text,
  village_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  foreign key (location_dataset_id, district_code)
    references public.administrative_units (dataset_id, code) on delete restrict,
  foreign key (location_dataset_id, subcounty_code)
    references public.administrative_units (dataset_id, code) on delete restrict,
  foreign key (location_dataset_id, parish_code)
    references public.administrative_units (dataset_id, code) on delete restrict,
  foreign key (location_dataset_id, village_code)
    references public.administrative_units (dataset_id, code) on delete restrict,
  check (parish_code is null or subcounty_code is not null),
  check (village_code is null or parish_code is not null)
);

create index farms_owner_created_idx
  on public.farms (owner_user_id, created_at desc);
create index farms_location_idx
  on public.farms (location_dataset_id, district_code);

create function public.validate_farm_location()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  dataset_status text;
  district_parent text;
  subcounty_parent text;
  parish_parent text;
  unit_status text;
begin
  select dataset.status
    into dataset_status
    from public.administrative_unit_datasets as dataset
    where dataset.id = new.location_dataset_id;

  if dataset_status is distinct from 'active' then
    raise exception 'Farm location dataset is not active.'
      using errcode = '23514';
  end if;

  select unit.status, unit.parent_code
    into unit_status, district_parent
    from public.administrative_units as unit
    where unit.dataset_id = new.location_dataset_id
      and unit.code = new.district_code
      and unit.level = 'district_city';
  if unit_status is distinct from 'active' then
    raise exception 'Farm district or city is not active.'
      using errcode = '23514';
  end if;

  if new.subcounty_code is not null then
    select unit.status, unit.parent_code
      into unit_status, subcounty_parent
      from public.administrative_units as unit
      where unit.dataset_id = new.location_dataset_id
        and unit.code = new.subcounty_code
        and unit.level = 'subcounty_division';
    if unit_status is distinct from 'active'
        or subcounty_parent is distinct from new.district_code then
      raise exception 'Farm subcounty or division is outside its district or city.'
        using errcode = '23514';
    end if;
  end if;

  if new.parish_code is not null then
    select unit.status, unit.parent_code
      into unit_status, parish_parent
      from public.administrative_units as unit
      where unit.dataset_id = new.location_dataset_id
        and unit.code = new.parish_code
        and unit.level = 'parish_ward';
    if unit_status is distinct from 'active'
        or parish_parent is distinct from new.subcounty_code then
      raise exception 'Farm parish or ward is outside its subcounty or division.'
        using errcode = '23514';
    end if;
  end if;

  if new.village_code is not null then
    select unit.status, unit.parent_code
      into unit_status, parish_parent
      from public.administrative_units as unit
      where unit.dataset_id = new.location_dataset_id
        and unit.code = new.village_code
        and unit.level = 'village_cell';
    if unit_status is distinct from 'active'
        or parish_parent is distinct from new.parish_code then
      raise exception 'Farm village or cell is outside its parish or ward.'
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

create trigger farms_location_check
before insert or update of
  location_dataset_id, district_code, subcounty_code, parish_code, village_code
on public.farms
for each row execute function public.validate_farm_location();

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger farms_set_updated_at
before update on public.farms
for each row execute function public.set_updated_at();

create function public.validate_farm_archive_state()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.archived_at is not null and (
    new.name is distinct from old.name
    or new.description is distinct from old.description
    or new.location_dataset_id is distinct from old.location_dataset_id
    or new.district_code is distinct from old.district_code
    or new.subcounty_code is distinct from old.subcounty_code
    or new.parish_code is distinct from old.parish_code
    or new.village_code is distinct from old.village_code
  ) then
    raise exception 'Archived farms are read-only.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger farms_archive_state_check
before update on public.farms
for each row execute function public.validate_farm_archive_state();

alter table public.administrative_unit_datasets enable row level security;
alter table public.administrative_units enable row level security;
alter table public.farms enable row level security;

create policy administrative_unit_datasets_read
  on public.administrative_unit_datasets for select to authenticated
  using (true);
create policy administrative_units_read
  on public.administrative_units for select to authenticated
  using (true);
create policy farms_owner_read
  on public.farms for select to authenticated
  using (owner_user_id = (select auth.uid()));
create policy farms_owner_insert
  on public.farms for insert to authenticated
  with check (owner_user_id = (select auth.uid()));
create policy farms_owner_update
  on public.farms for update to authenticated
  using (owner_user_id = (select auth.uid()))
  with check (owner_user_id = (select auth.uid()));

revoke all on public.administrative_unit_datasets from anon, authenticated;
revoke all on public.administrative_units from anon, authenticated;
revoke all on public.farms from anon, authenticated;
grant select on public.administrative_unit_datasets, public.administrative_units
  to authenticated;
grant select on public.farms to authenticated;
grant insert (name, description, location_dataset_id, district_code,
  subcounty_code, parish_code, village_code) on public.farms to authenticated;
grant update (name, description, location_dataset_id, district_code,
  subcounty_code, parish_code, village_code, archived_at)
  on public.farms to authenticated;
revoke all on function public.validate_administrative_unit_parent() from public;
revoke all on function public.validate_farm_location() from public;
revoke all on function public.set_updated_at() from public;
revoke all on function public.validate_farm_archive_state() from public;
