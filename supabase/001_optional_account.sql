begin;
-- Run once in the intended Supabase project. All application data is owner-scoped.
create table public.vi_reports (
  user_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  created_at timestamptz not null default now(),
  source_url text not null default '' check (char_length(source_url) <= 2048),
  description text not null default '' check (char_length(description) <= 20000),
  text_only boolean not null default false,
  summary text not null default '' check (char_length(summary) <= 3000),
  result jsonb not null check (jsonb_typeof(result) = 'object' and pg_column_size(result) <= 262144),
  checks jsonb not null default '{}'::jsonb check (jsonb_typeof(checks) = 'object' and pg_column_size(checks) <= 8192),
  primary key(user_id,id)
);
create index vi_reports_recent on public.vi_reports(user_id,created_at desc,id);
create table public.vi_comparisons (
  user_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  signature text not null check (char_length(signature) <= 120),
  report_ids uuid[] not null check (cardinality(report_ids) between 2 and 3 and array_position(report_ids,null) is null),
  primary key(user_id,id), unique(user_id,signature)
);
create index vi_comparisons_recent on public.vi_comparisons(user_id,created_at desc,id);
alter table public.vi_reports enable row level security;
alter table public.vi_comparisons enable row level security;
revoke all on public.vi_reports, public.vi_comparisons from public, anon, authenticated;
grant select,insert,update,delete on public.vi_reports, public.vi_comparisons to authenticated;
create policy vi_reports_select on public.vi_reports for select to authenticated using ((select auth.uid()) = user_id);
create policy vi_reports_insert on public.vi_reports for insert to authenticated with check ((select auth.uid()) = user_id);
create policy vi_reports_update on public.vi_reports for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy vi_reports_delete on public.vi_reports for delete to authenticated using ((select auth.uid()) = user_id);
create policy vi_comparisons_select on public.vi_comparisons for select to authenticated using ((select auth.uid()) = user_id);
create policy vi_comparisons_insert on public.vi_comparisons for insert to authenticated with check ((select auth.uid()) = user_id and (select count(*) from public.vi_reports r where r.user_id=vi_comparisons.user_id and r.id=any(vi_comparisons.report_ids))=cardinality(report_ids));
create policy vi_comparisons_update on public.vi_comparisons for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id and (select count(*) from public.vi_reports r where r.user_id=vi_comparisons.user_id and r.id=any(vi_comparisons.report_ids))=cardinality(report_ids));
create policy vi_comparisons_delete on public.vi_comparisons for delete to authenticated using ((select auth.uid()) = user_id);
-- If a report is deleted, remove any comparison that references it; no copy of that report survives in a comparison.
create function public.vi_cleanup_comparisons() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.vi_comparisons where user_id=old.user_id and old.id=any(report_ids);
  return old;
end;
$$;
revoke all on function public.vi_cleanup_comparisons() from public, anon, authenticated;
create trigger vi_report_deleted after delete on public.vi_reports for each row execute function public.vi_cleanup_comparisons();
commit;
