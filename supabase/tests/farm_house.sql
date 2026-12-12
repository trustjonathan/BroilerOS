begin;

select plan(33);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at
) values
  ('00000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated',
    'farm-owner-one@example.test', '', now()),
  ('00000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated',
    'farm-owner-two@example.test', '', now());

insert into public.administrative_unit_datasets (
  id, source, source_version, source_date
) values ('10000000-0000-4000-8000-000000000001', 'synthetic-test', 'v1', current_date);

insert into public.administrative_units (dataset_id, code, name, level, parent_code)
values
  ('10000000-0000-4000-8000-000000000001', 'D1', 'Test District', 'district_city', null),
  ('10000000-0000-4000-8000-000000000001', 'D2', 'Other District', 'district_city', null),
  ('10000000-0000-4000-8000-000000000001', 'S1', 'Test Subcounty', 'subcounty_division', 'D1'),
  ('10000000-0000-4000-8000-000000000001', 'P1', 'Test Parish', 'parish_ward', 'S1'),
  ('10000000-0000-4000-8000-000000000001', 'V1', 'Test Village', 'village_cell', 'P1');

insert into public.farms (
  id, owner_user_id, name, location_dataset_id, district_code
) values
  ('20000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001', 'Farm One',
    '10000000-0000-4000-8000-000000000001', 'D1'),
  ('20000000-0000-4000-8000-000000000002',
    '00000000-0000-4000-8000-000000000002', 'Farm Two',
    '10000000-0000-4000-8000-000000000001', 'D2');

insert into public.houses (id, farm_id, name, planned_capacity)
values
  ('30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001', 'House One', null),
  ('30000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000002', 'House One', 100);

select has_table('public', 'administrative_unit_datasets', 'dataset versions are stored');
select has_table('public', 'administrative_units', 'administrative units are stored');
select has_table('public', 'farms', 'farms are stored');
select has_table('public', 'houses', 'houses are stored');
select ok((select relrowsecurity from pg_class where oid = 'public.farms'::regclass),
  'farms have RLS enabled');
select ok((select relrowsecurity from pg_class where oid = 'public.houses'::regclass),
  'houses have RLS enabled');
select ok(not has_table_privilege('anon', 'public.farms', 'select'),
  'anonymous role cannot read farms');
select ok(not has_table_privilege('anon', 'public.houses', 'select'),
  'anonymous role cannot read houses');
select ok(not has_table_privilege('anon', 'public.farms', 'insert'),
  'anonymous role cannot insert farms');
select ok(not has_table_privilege('authenticated', 'public.farms', 'delete'),
  'farm deletion is not granted');
select ok(not has_table_privilege('authenticated', 'public.houses', 'delete'),
  'house deletion is not granted');
select ok(not has_column_privilege('authenticated', 'public.farms', 'owner_user_id', 'update'),
  'farm ownership cannot be updated by browser roles');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

select is((select count(*)::integer from public.farms), 1,
  'owner sees only their farm');
select is((select count(*)::integer from public.houses), 1,
  'owner sees only houses in their farm');
select lives_ok(
  $$insert into public.farms (name, location_dataset_id, district_code)
    values ('New Farm', '10000000-0000-4000-8000-000000000001', 'D1')$$,
  'owner can create a farm with server-derived identity');
select is((select owner_user_id from public.farms where name = 'New Farm'),
  '00000000-0000-4000-8000-000000000001'::uuid,
  'farm ownership is derived from auth.uid()');
select throws_ok(
  $$insert into public.farms (owner_user_id, name, location_dataset_id, district_code)
    values ('00000000-0000-4000-8000-000000000002', 'Spoofed Farm',
      '10000000-0000-4000-8000-000000000001', 'D1')$$,
  '42501', null, 'browser cannot supply owner identity');
select throws_ok(
  $$insert into public.farms (name, location_dataset_id, district_code, subcounty_code)
    values ('Wrong Hierarchy', '10000000-0000-4000-8000-000000000001', 'D2', 'S1')$$,
  '23514', null, 'farm location levels must follow the approved hierarchy');
select throws_ok(
  $$insert into public.houses (farm_id, name, planned_capacity)
    values ('20000000-0000-4000-8000-000000000001', 'hOuSe oNe', null)$$,
  '23505', null, 'house names are unique case-insensitively within a farm');
select throws_ok(
  $$insert into public.houses (farm_id, name, planned_capacity)
    values ('20000000-0000-4000-8000-000000000001', 'Invalid Capacity', 0)$$,
  '23514', null, 'planned capacity must be positive when supplied');
select lives_ok(
  $$insert into public.houses (farm_id, name, planned_capacity)
    values ('20000000-0000-4000-8000-000000000001', 'Second House', 1)$$,
  'owner can add a house with a positive capacity');
select lives_ok(
  $$update public.farms set archived_at = now()
    where id = '20000000-0000-4000-8000-000000000001'$$,
  'owner can archive a farm');
select throws_ok(
  $$insert into public.houses (farm_id, name)
    values ('20000000-0000-4000-8000-000000000001', 'Archived Farm House')$$,
  '23514', null, 'archived farms cannot receive new houses');
select throws_ok(
  $$update public.farms set name = 'Changed Archived Farm'
    where id = '20000000-0000-4000-8000-000000000001'$$,
  '23514', null, 'archived farms are read-only');
select lives_ok(
  $$update public.farms set archived_at = null
    where id = '20000000-0000-4000-8000-000000000001'$$,
  'owner can restore an archived farm');
select throws_ok(
  $$insert into public.houses (farm_id, name)
    values ('20000000-0000-4000-8000-000000000002', 'Other Farm House')$$,
  '42501', null, 'owner cannot add a house to another account farm');
select lives_ok(
  $$update public.houses set archived_at = now()
    where id = '30000000-0000-4000-8000-000000000001'$$,
  'owner can archive a house');
select throws_ok(
  $$update public.houses set name = 'Changed Archived House'
    where id = '30000000-0000-4000-8000-000000000001'$$,
  '23514', null, 'archived houses are read-only');
select is((select count(*)::integer from public.houses
    where id = '30000000-0000-4000-8000-000000000001'
      and archived_at is not null), 1,
  'archived houses remain visible to their owner');
select lives_ok(
  $$update public.houses set archived_at = null
    where id = '30000000-0000-4000-8000-000000000001'$$,
  'owner can restore an archived house');

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select is((select count(*)::integer from public.farms), 1,
  'second owner sees only their farm');
select is((select count(*)::integer from public.houses), 1,
  'second owner sees only houses in their farm');
select throws_ok(
  $$insert into public.houses (farm_id, name)
    values ('20000000-0000-4000-8000-000000000001', 'Cross Account')$$,
  '42501', null, 'second owner cannot add a house to the first owner farm');

select * from finish();
rollback;
