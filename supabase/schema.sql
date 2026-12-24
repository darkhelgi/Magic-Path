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
-- С версии 2.51 имя для рейтинга — два номера из готовых списков игры («0-3»). Имена, вписанные руками раньше, никто не видит.
create or replace view public.tropinka_board as
  select id, name, face, stage, xp, rank, stars, updated_at
  from public.tropinka_kids where public and name ~ '^[0-9]{1,2}-[0-9]{1,2}$';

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

-- ===== Статистика для авторов, без имён (с версии 2.33) =====
-- Игра присылает по каждому ребёнку случайный номер (в этой таблице он не связан с именем, семьёй или устройством;
-- тот же номер лежит в облачном сохранении семьи, чтобы статистику можно было удалить вместе с ребёнком)
-- и по дням: сколько троп пройдено, сколько ответов (верных и неверных), сколько секунд ушло на задания.
-- Плюс ступень, язык и версия игры. Ни имён, ни героев, ни почты. Отправляется, только если родитель разрешил.
-- Читать таблицу напрямую не может никто: только сводку через tropinka_admin_stats и только админ.
create table if not exists public.tropinka_stats (
  kid        uuid not null,
  day        date not null,
  stage      smallint not null check (stage between 1 and 5),
  lang       text not null check (lang in ('ru', 'he')),
  ver        text not null default '' check (char_length(ver) <= 16),
  paths      integer not null default 0 check (paths between 0 and 500),
  answers    integer not null default 0 check (answers between 0 and 10000),
  rights     integer not null default 0 check (rights between 0 and 10000),
  secs       integer not null default 0 check (secs between 0 and 86400),
  updated_at timestamptz not null default now(),
  primary key (kid, day)
);
create index if not exists tropinka_stats_day on public.tropinka_stats (day);
alter table public.tropinka_stats enable row level security;
revoke all on public.tropinka_stats from anon, authenticated;

-- Кто видит админку: почта аккаунта (того же входа, что у семей в игре). Добавляется вручную:
--   insert into public.tropinka_admins (email) values ('почта@пример.ru') on conflict do nothing;
create table if not exists public.tropinka_admins (email text primary key check (email = lower(btrim(email))));
alter table public.tropinka_admins enable row level security;
revoke all on public.tropinka_admins from anon, authenticated;

-- Игра присылает до 12 детей за раз, по каждому дни за последний месяц. Повторная отправка того же дня
-- не удваивает цифры: берётся большее из старого и нового.
create or replace function public.tropinka_stat(p jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 12 then raise exception 'bad stats'; end if;
  insert into public.tropinka_stats as s (kid, day, stage, lang, ver, paths, answers, rights, secs)
  select (r->>'kid')::uuid, d.key::date,
         least(greatest(coalesce((r->>'stage')::int, 4), 1), 5),
         case when r->>'lang' = 'he' then 'he' else 'ru' end,
         left(coalesce(r->>'ver', ''), 16),
         least(greatest(coalesce((d.value->>'n')::int, 0), 0), 500),
         least(greatest(coalesce((d.value->>'a')::int, 0), 0), 10000),
         least(greatest(coalesce((d.value->>'r')::int, 0), 0), 10000),
         least(greatest(coalesce((d.value->>'s')::int, 0), 0), 86400)
  from jsonb_array_elements(p) r, jsonb_each(case when jsonb_typeof(r->'days') = 'object' then r->'days' else '{}'::jsonb end) d
  where d.key ~ '^\d{4}-\d{2}-\d{2}$' and d.key::date between current_date - 40 and current_date + 1
  on conflict (kid, day) do update set
    stage = excluded.stage, lang = excluded.lang, ver = excluded.ver,
    paths = greatest(s.paths, excluded.paths), answers = greatest(s.answers, excluded.answers),
    rights = greatest(s.rights, excluded.rights), secs = greatest(s.secs, excluded.secs), updated_at = now();
  get diagnostics n = row_count;
  return n;
end $$;

-- Стереть статистику удалённых детей (с версии 2.49). Номер случайный и известен только игре этой семьи,
-- поэтому вход не нужен: удалить можно лишь то, чей номер знаешь.
create or replace function public.tropinka_forget(p uuid[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if coalesce(cardinality(p), 0) > 24 then raise exception 'too many'; end if;
  delete from public.tropinka_stats where kid = any (p);
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.tropinka_is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.tropinka_admins a join auth.users u on lower(u.email) = a.email where u.id = auth.uid());
$$;

-- Сводка для админки за дни [d_from, d_to]. Только средние и суммы, ни одного номера ребёнка.
create or replace function public.tropinka_admin_stats(d_from date, d_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare res jsonb;
begin
  if not public.tropinka_is_admin() then raise exception 'not admin' using errcode = '42501'; end if;
  if d_to < d_from or d_to - d_from > 400 then raise exception 'bad range'; end if;
  with
  s as (select * from public.tropinka_stats where day between d_from and d_to and (paths > 0 or answers > 0)),
  firsts as (select kid, min(day) as first_day from public.tropinka_stats where paths > 0 or answers > 0 group by kid),
  last_row as (select distinct on (kid) kid, stage, lang, ver from s order by kid, day desc),
  per_kid as (select kid, count(*) as days, sum(secs) as secs, sum(paths) as paths from s group by kid),
  series as (select g::date as day from generate_series(d_from, d_to, interval '1 day') g)
  select jsonb_build_object(
    'from', d_from, 'to', d_to,
    'players_all', (select count(*) from firsts),
    'players', (select count(*) from per_kid),
    'new', (select count(*) from firsts where first_day between d_from and d_to),
    'active_day', (select count(*) from s where day = d_to),
    'active_7', (select count(distinct kid) from s where day > d_to - 7),
    'active_30', (select count(distinct kid) from s where day > d_to - 30),
    'player_days', (select count(*) from s),
    'avg_min', (select round(avg(secs) / 60.0, 1) from s),
    'median_min', (select round((percentile_cont(0.5) within group (order by secs) / 60.0)::numeric, 1) from s),
    'avg_paths', (select round(avg(paths), 2) from s),
    'avg_answers', (select round(avg(answers), 1) from s),
    'accuracy', (select round(100.0 * sum(rights) / nullif(sum(answers), 0)) from s),
    'avg_days', (select round(avg(days), 1) from per_kid),
    'paths_total', (select coalesce(sum(paths), 0) from s),
    'hours_total', (select round(coalesce(sum(secs), 0) / 3600.0, 1) from s),
    'families_cloud', (select count(*) from public.tropinka_saves),
    'kids_cloud', (select count(*) from public.tropinka_kids),
    'kids_rating', (select count(*) from public.tropinka_kids where public),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', x.day, 'players', x.players, 'paths', x.paths,
                'avg_min', x.avg_min, 'avg_paths', x.avg_paths) order by x.day), '[]'::jsonb) from (
              select series.day, count(s.kid) players, coalesce(sum(s.paths), 0) paths,
                     round(avg(s.secs) / 60.0, 1) avg_min, round(avg(s.paths), 2) avg_paths
              from series left join s on s.day = series.day group by series.day) x),
    'by_stage', (select coalesce(jsonb_agg(jsonb_build_object('stage', x.stage, 'players', x.players, 'avg_min', x.avg_min,
                'avg_paths', x.avg_paths, 'accuracy', x.accuracy) order by x.stage), '[]'::jsonb) from (
              select stage, count(distinct kid) players, round(avg(secs) / 60.0, 1) avg_min, round(avg(paths), 2) avg_paths,
                     round(100.0 * sum(rights) / nullif(sum(answers), 0)) accuracy
              from s group by stage) x),
    'by_lang', (select coalesce(jsonb_object_agg(lang, n), '{}'::jsonb) from (select lang, count(*) n from last_row group by lang) x),
    'by_ver', (select coalesce(jsonb_object_agg(ver, n), '{}'::jsonb) from (select ver, count(*) n from last_row group by ver) x)
  ) into res;
  return res;
end $$;

revoke all on function public.tropinka_stat(jsonb) from public;
grant execute on function public.tropinka_stat(jsonb) to anon, authenticated;
revoke all on function public.tropinka_forget(uuid[]) from public;
grant execute on function public.tropinka_forget(uuid[]) to anon, authenticated;
revoke all on function public.tropinka_is_admin() from public, anon;
grant execute on function public.tropinka_is_admin() to authenticated;
revoke all on function public.tropinka_admin_stats(date, date) from public, anon;
grant execute on function public.tropinka_admin_stats(date, date) to authenticated;

-- ===== Сообщения об ошибках (с версии 2.48), как в Гео =====
-- Кнопка «Сообщить об ошибке»: текст, снимок экрана и что было на экране (meta). Ни имени ребёнка, ни номера семьи.
-- Почта для ответа — только если родитель сам её написал. Отправить может любой, даже без аккаунта;
-- читать, отмечать «решено» и удалять — только админ (tropinka_admins), на странице admin.html.
create table if not exists public.tropinka_bugs (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  comment     text not null check (char_length(btrim(comment)) between 1 and 3000),
  contact     text check (char_length(contact) <= 120),
  meta        jsonb not null default '{}'::jsonb check (pg_column_size(meta) <= 8000),
  image_path  text,
  status      text not null default 'new' check (status in ('new', 'done')),
  resolved_at timestamptz,
  check (image_path is null or image_path = id::text || '.jpg')
);
create index if not exists tropinka_bugs_status_time on public.tropinka_bugs (status, created_at desc);
alter table public.tropinka_bugs enable row level security;
revoke all on public.tropinka_bugs from anon, authenticated;
-- дату и отметку «решено» отправитель задать не может
grant insert (id, comment, contact, meta, image_path) on public.tropinka_bugs to anon, authenticated;
grant select, delete on public.tropinka_bugs to authenticated;
grant update (status, resolved_at) on public.tropinka_bugs to authenticated;
drop policy if exists "bug insert" on public.tropinka_bugs;
create policy "bug insert" on public.tropinka_bugs for insert to anon, authenticated with check (status = 'new' and resolved_at is null);
drop policy if exists "bug admin read" on public.tropinka_bugs;
create policy "bug admin read" on public.tropinka_bugs for select to authenticated using (public.tropinka_is_admin());
drop policy if exists "bug admin update" on public.tropinka_bugs;
create policy "bug admin update" on public.tropinka_bugs for update to authenticated using (public.tropinka_is_admin()) with check (public.tropinka_is_admin());
drop policy if exists "bug admin delete" on public.tropinka_bugs;
create policy "bug admin delete" on public.tropinka_bugs for delete to authenticated using (public.tropinka_is_admin());

-- Защита от потока: не больше 30 сообщений за 10 минут на всю игру.
create or replace function public.tropinka_bugs_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.tropinka_bugs where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'too many bug reports, try later' using errcode = '54000';
  end if;
  return new;
end $$;
drop trigger if exists tropinka_bugs_limit on public.tropinka_bugs;
create trigger tropinka_bugs_limit before insert on public.tropinka_bugs for each row execute function public.tropinka_bugs_limit();

-- Снимки: закрытая папка, только JPEG до 3 МБ. Положить новый файл может любой, смотреть и удалять — админ.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tropinka-bugs', 'tropinka-bugs', false, 3145728, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'];
drop policy if exists "tropinka bug shot upload" on storage.objects;
create policy "tropinka bug shot upload" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'tropinka-bugs' and name ~ '^[0-9a-f-]{36}\.jpg$');
drop policy if exists "tropinka bug shot admin read" on storage.objects;
create policy "tropinka bug shot admin read" on storage.objects for select to authenticated using (bucket_id = 'tropinka-bugs' and public.tropinka_is_admin());
drop policy if exists "tropinka bug shot admin delete" on storage.objects;
create policy "tropinka bug shot admin delete" on storage.objects for delete to authenticated using (bucket_id = 'tropinka-bugs' and public.tropinka_is_admin());

-- ===== Чтение новых сообщений для ежедневного разбора (tools/bugs.py) =====
-- Отдельный ключ только на чтение: по нему видны новые сообщения об ошибках и их снимки и больше ничего —
-- ни детей, ни аккаунтов, ни статистики. Изменить или удалить с ним ничего нельзя. Почты для ответа в выдаче нет, только отметка, что она есть.
-- Ключ приходит в заголовке x-tropinka-reader. В базе лежит только его отпечаток, прочитать сам ключ потом нельзя.
-- Завести ключ или заменить старый (SQL Editor):  select public.tropinka_new_reader_key();
-- Отключить чтение:                               delete from public.tropinka_reader;
create table if not exists public.tropinka_reader (
  one     boolean primary key default true check (one),
  hash    text not null,
  made_at timestamptz not null default now()
);
alter table public.tropinka_reader enable row level security;
revoke all on public.tropinka_reader from anon, authenticated;

create or replace function public.tropinka_new_reader_key() returns text
language plpgsql security definer set search_path = '' as $$
declare k text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  insert into public.tropinka_reader (one, hash) values (true, encode(sha256(convert_to(k, 'UTF8')), 'hex'))
    on conflict (one) do update set hash = excluded.hash, made_at = now();
  return k;
end $$;

-- Ключ узнаётся и с лишним вокруг: «Bearer», пробелы, кавычки, заглавные буквы.
create or replace function public.tropinka_is_reader() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.tropinka_reader r where r.hash =
    encode(sha256(convert_to(substring(lower(nullif(current_setting('request.headers', true), '')::json ->> 'x-tropinka-reader') from '[0-9a-f]{64}'), 'UTF8')), 'hex'));
$$;

create or replace function public.tropinka_bug_feed() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare h text := coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-tropinka-reader', '');
begin
  if not public.tropinka_is_reader() then
    -- причина отказа без самого ключа: сколько знаков пришло, похоже ли это на ключ, когда ключ в базе создан
    raise exception 'not reader: % characters came, % a key; the key in the base was made %', length(h),
      case when lower(h) ~ '[0-9a-f]{64}' then 'like' else 'not like' end,
      coalesce((select to_char(made_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI "UTC"') from public.tropinka_reader), 'never') using errcode = '42501';
  end if;
  return (select coalesce(jsonb_agg(to_jsonb(b) order by b.created_at), '[]'::jsonb) from (
    select id, created_at, comment, contact is not null as has_contact, meta, image_path
    from public.tropinka_bugs where status = 'new' order by created_at limit 200) b);
end $$;

revoke all on function public.tropinka_new_reader_key() from public, anon, authenticated;
revoke all on function public.tropinka_is_reader() from public;
grant execute on function public.tropinka_is_reader() to anon, authenticated;
revoke all on function public.tropinka_bug_feed() from public, authenticated;
grant execute on function public.tropinka_bug_feed() to anon;
drop policy if exists "tropinka bug shot reader" on storage.objects;
create policy "tropinka bug shot reader" on storage.objects for select to anon using (bucket_id = 'tropinka-bugs' and public.tropinka_is_reader());
