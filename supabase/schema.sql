-- Общий рейтинг и облачное сохранение «Заколдованной тропинки».
-- Выполнить в Supabase: SQL Editor → вставить весь файл → Run. Файл можно запускать повторно (после обновлений).
--
-- Как устроено:
--   * Аккаунт заводит родитель (почта и пароль). У детей аккаунтов нет.
--   * tropinka_saves — облачная копия всех детей семьи. Видит и меняет только сама семья.
--   * tropinka_kids — по строке на ребёнка: имя для рейтинга, лицо героя, ступень, опыт, звание, тропы.
--     Семья видит и меняет только свои строки.
--   * tropinka_board — то, что видят все: только дети, которых родитель включил в рейтинг (public = true).
--     В нём нет ни почты, ни номера семьи.

-- ===== Облачное сохранение семьи =====
create table if not exists public.tropinka_saves (
  family     uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb check (pg_column_size(data) < 500000),
  version    text not null default '' check (char_length(version) <= 16),
  updated_at timestamptz not null default now()
);
alter table public.tropinka_saves enable row level security;
drop policy if exists "own save" on public.tropinka_saves;
create policy "own save" on public.tropinka_saves for all using (auth.uid() = family) with check (auth.uid() = family);

-- ===== Дети семьи =====
create table if not exists public.tropinka_kids (
  id         uuid primary key default gen_random_uuid(),
  family     uuid not null references auth.users(id) on delete cascade,
  local_id   text not null check (char_length(local_id) between 1 and 40),   -- номер ребёнка внутри игры
  name       text not null check (char_length(btrim(name)) between 1 and 20),
  face       jsonb not null default '{}'::jsonb check (pg_column_size(face) < 4000), -- настройки героя, чтобы нарисовать лицо
  stage      smallint not null default 4 check (stage between 1 and 5),      -- ступень по возрасту
  xp         integer not null default 0 check (xp between 0 and 1000000),
  rank       smallint not null default 1 check (rank between 1 and 20),
  stars      integer not null default 0 check (stars between 0 and 100000),  -- пройдено троп
  public     boolean not null default false,                                 -- родитель включил в общий рейтинг
  updated_at timestamptz not null default now(),
  unique (family, local_id)
);
create index if not exists tropinka_kids_board on public.tropinka_kids (stage, xp desc) where public;
-- одинаковые имена в общем рейтинге путают детей: среди включённых имя уникально без учёта регистра
create unique index if not exists tropinka_kids_name_uniq on public.tropinka_kids (lower(btrim(name))) where public;

alter table public.tropinka_kids enable row level security;
drop policy if exists "own kids" on public.tropinka_kids;
create policy "own kids" on public.tropinka_kids for all using (auth.uid() = family) with check (auth.uid() = family);

-- не больше 12 детей на семью
create or replace function public.tropinka_kids_limit() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.tropinka_kids where family = new.family) >= 12 then
    raise exception 'too many kids';
  end if;
  return new;
end $$;
drop trigger if exists tropinka_kids_limit on public.tropinka_kids;
create trigger tropinka_kids_limit before insert on public.tropinka_kids for each row execute function public.tropinka_kids_limit();

create or replace function public.tropinka_touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists tropinka_kids_touch on public.tropinka_kids;
create trigger tropinka_kids_touch before update on public.tropinka_kids for each row execute function public.tropinka_touch();
drop trigger if exists tropinka_saves_touch on public.tropinka_saves;
create trigger tropinka_saves_touch before update on public.tropinka_saves for each row execute function public.tropinka_touch();

-- ===== Общий рейтинг: то, что видят все =====
-- Представление работает с правами владельца, поэтому показывает чужих детей, но только включённых и только эти поля.
create or replace view public.tropinka_board as
  select id, name, face, stage, xp, rank, stars, updated_at
  from public.tropinka_kids where public;

-- Свободно ли имя для рейтинга (для подсказки родителю до сохранения).
create or replace function public.tropinka_name_taken(n text, kid uuid default null) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.tropinka_kids
                 where public and lower(btrim(name)) = lower(btrim(n)) and id is distinct from kid);
$$;

-- Место ребёнка среди сверстников (той же ступени) и сколько их всего.
create or replace function public.tropinka_place(kid uuid) returns table (place bigint, total bigint)
language sql stable security definer set search_path = '' as $$
  with me as (select stage, xp from public.tropinka_kids where id = kid and public)
  select (select count(*) from public.tropinka_kids k, me where k.public and k.stage = me.stage and k.xp > me.xp) + 1,
         (select count(*) from public.tropinka_kids k, me where k.public and k.stage = me.stage)
  from me;
$$;

-- Удалить аккаунт семьи целиком (сохранение и дети удалятся каскадом).
create or replace function public.tropinka_delete_me() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;

-- ===== Права для Data API =====
revoke all on public.tropinka_kids, public.tropinka_saves from anon;
grant select, insert, update, delete on public.tropinka_kids, public.tropinka_saves to authenticated;
grant select on public.tropinka_board to anon, authenticated;
revoke all on function public.tropinka_name_taken(text, uuid) from public;
grant execute on function public.tropinka_name_taken(text, uuid) to anon, authenticated;
revoke all on function public.tropinka_place(uuid) from public;
grant execute on function public.tropinka_place(uuid) to anon, authenticated;
revoke all on function public.tropinka_delete_me() from public, anon;
grant execute on function public.tropinka_delete_me() to authenticated;
