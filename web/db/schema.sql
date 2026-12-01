-- 여러 번 실행해도 안전해야 한다. 컬럼·CHECK를 바꿀 때는 ALTER를 함께 쓴다.
create table if not exists leads (
  id          text primary key default gen_random_uuid()::text,
  company     text not null check (char_length(btrim(company)) between 1 and 200),
  contact     text not null default '',
  email       text not null default '',
  phone       text not null default '',
  value       bigint not null default 0 check (value between 0 and 1000000000000000),
  stage       text not null default 'lead'
              check (stage in ('lead', 'contact', 'meeting', 'proposal', 'nego', 'won', 'lost')),
  priority    text not null default 'mid' check (priority in ('high', 'mid', 'low')),
  owner       text not null default '',
  next_action text not null default '',
  next_date   date,
  source      text not null default '',
  close_date  date,
  notes       text not null default '',
  created_at  timestamptz not null default now()
);

-- 앱 사용자. 로컬에서는 db:init이 로그인과 비밀번호를 설정한다.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'crm_app') then
    create role crm_app nologin;
  end if;
end $$;

grant usage on schema public to crm_app;

-- 새 테이블에도 아래 순서(회수 → GRANT → RLS → 정책)를 똑같이 적용한다.
revoke all on leads from public;
-- Supabase의 API 역할은 차단한다. 로컬에는 없는 역할이라 있을 때만 실행한다.
do $$
declare
  api_role text;
begin
  for api_role in select rolname from pg_roles where rolname in ('anon', 'authenticated') loop
    execute format('revoke all on leads from %I', api_role);
  end loop;
end $$;

revoke all on leads from crm_app;
grant select, insert, update, delete on leads to crm_app;

alter table leads enable row level security;
drop policy if exists crm_app_all on leads;
create policy crm_app_all on leads for all to crm_app using (true) with check (true);
