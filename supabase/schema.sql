-- 구독 정리함 데이터베이스 설정
-- Supabase의 SQL Editor에 전체를 붙여 넣고 Run을 한 번만 누르면 된다.


-- 1. 구독 표 -----------------------------------------------------------------

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  -- 주인. 로그인한 사람의 id가 저절로 들어간다.
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  category text not null check (char_length(category) between 1 and 20),
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null default 'KRW' check (currency in ('KRW', 'USD')),
  cycle text not null default 'monthly' check (cycle in ('monthly', 'yearly')),
  -- 원래 결제일(1~31)
  billing_day int not null check (billing_day between 1 and 31),
  -- 다음 결제일
  next_billing_on date not null,
  -- 해지 후보 표시
  is_candidate boolean not null default false,
  -- 해지한 날. 쓰는 중이면 비어 있다.
  canceled_on date,
  created_at timestamptz not null default now(),
  -- 아래 결제 내역 표에서 "구독과 주인"을 함께 가리키려고 필요하다.
  unique (id, user_id)
);


-- 2. 결제 내역 표 --------------------------------------------------------------

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subscription_id uuid not null,
  paid_on date not null,
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null default 'KRW' check (currency in ('KRW', 'USD')),
  status text not null default 'paid' check (status in ('paid', 'refunded', 'failed')),
  -- 영수증 파일의 위치. 없으면 비어 있다.
  receipt_path text,
  created_at timestamptz not null default now(),
  -- 같은 구독의 결제가 같은 날짜에 두 번 적히지 않게 한다.
  unique (subscription_id, paid_on),
  -- 내 구독에만 결제 내역을 달 수 있다. 구독을 지우면 결제 내역도 함께 지워진다.
  foreign key (subscription_id, user_id)
    references public.subscriptions (id, user_id) on delete cascade
);

-- 내 결제 내역을 날짜순으로 빨리 찾기 위한 색인
create index payments_user_date on public.payments (user_id, paid_on desc);


-- 3. 보안 규칙(RLS): 로그인한 사람은 자기 것만 보고 고칠 수 있다 -------------------------

alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;

-- 로그인한 사람(authenticated)에게만 표를 열어 준다.
grant select, insert, update, delete on public.subscriptions to authenticated;
grant select, insert, update, delete on public.payments to authenticated;

create policy "내 구독만" on public.subscriptions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "내 결제 내역만" on public.payments
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);


-- 4. 영수증 보관함 --------------------------------------------------------------
-- 누구나 볼 수 없는 비공개 보관함. PDF와 사진만, 한 파일에 5MB까지 받는다.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'receipts', 'receipts', false, 5 * 1024 * 1024,
  array['application/pdf', 'image/png', 'image/jpeg']
)
on conflict (id) do nothing;

-- 파일은 "내 id/파일 이름" 폴더에 들어간다. 폴더 이름이 내 id일 때만 다룰 수 있다.
create policy "내 영수증만 보기" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "내 영수증만 올리기" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "내 영수증만 지우기" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
