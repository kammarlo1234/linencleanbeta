-- 라인앤클린 견적 요청 테이블 (Supabase → SQL Editor에 붙여넣고 Run)

create table if not exists public.quotes (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name)  between 1 and 100),
  phone       text not null check (char_length(phone) between 5 and 30),
  addr        text not null check (char_length(addr)  between 1 and 200),
  size        text not null check (char_length(size)  between 1 and 20),
  freq        text not null check (char_length(freq)  between 1 and 30),
  start_date  date,
  note        text check (char_length(note) <= 1000),
  status      text not null default 'new' check (status in ('new', 'contacted', 'done')),
  memo        text check (char_length(memo) <= 2000)
);

alter table public.quotes enable row level security;

-- 방문자(비로그인): 견적 "등록"만 가능. 조회/수정/삭제는 불가
drop policy if exists "방문자 견적 등록" on public.quotes;
create policy "방문자 견적 등록" on public.quotes
  for insert to anon
  with check (status = 'new' and memo is null);

-- 로그인한 관리자: 조회 / 수정 / 삭제
drop policy if exists "관리자 조회" on public.quotes;
create policy "관리자 조회" on public.quotes for select to authenticated using (true);

drop policy if exists "관리자 수정" on public.quotes;
create policy "관리자 수정" on public.quotes for update to authenticated using (true) with check (true);

drop policy if exists "관리자 삭제" on public.quotes;
create policy "관리자 삭제" on public.quotes for delete to authenticated using (true);

grant insert on public.quotes to anon;
grant select, update, delete on public.quotes to authenticated;
