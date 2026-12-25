-- Volley-étude : base de données (Supabase)
-- À exécuter une seule fois dans Supabase > SQL Editor.

create table if not exists public.members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  level text not null default 'pending' check (level in ('pending','interact','admin','owner')),
  created_at timestamptz not null default now()
);

create table if not exists public.rules (
  coll text primary key,
  r text not null, w text not null,
  self_r text, self_w text
);

create table if not exists public.docs (
  path text primary key,
  coll text not null,
  doc_id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint path_ok check (path = coll || '/' || doc_id)
);
create index if not exists docs_coll on public.docs(coll);

insert into public.rules(coll,r,w,self_r,self_w) values
  ('config','view','admin',null,null),
  ('eleves','admin','admin',null,null),
  ('presences','admin','admin',null,null),
  ('evenements','view','admin',null,null),
  ('annonces','view','admin',null,null),
  ('fiches','admin','admin','interact','interact'),
  ('blessures','admin','admin',null,null),
  ('rdv','admin','admin',null,null),
  ('roles','admin','admin',null,null),
  ('signalements','admin','admin','interact','interact'),
  ('tests','admin','admin',null,null),
  ('programmes','interact','admin',null,null),
  ('parents','admin','admin','interact','admin'),
  ('demandes','admin','admin','interact','interact'),
  ('enseignants','admin','admin','interact','admin'),
  ('demandesEns','admin','admin','interact','interact'),
  ('transmissions','admin','admin','interact','interact'),
  ('finances','admin','admin',null,null),
  ('paieEnc','admin','admin',null,null),
  ('heures','owner','owner','admin','admin'),
  ('heuresEnc','admin','owner','admin','admin'),
  ('dons','owner','owner','interact','interact'),
  ('donsEnc','admin','owner','interact','interact'),
  ('stages','admin','admin',null,null),
  ('journaux','admin','admin',null,null),
  ('canaux','interact','admin','interact','interact'),
  ('canauxP','admin','admin',null,null),
  ('fils','admin','admin','interact','interact'),
  ('filsRep','admin','admin','interact','admin'),
  ('forme','admin','admin','interact','interact'),
  ('videos','interact','admin',null,null),
  ('invitations','admin','admin',null,null),
  ('profils','interact','admin','interact','interact'),
  ('recups','interact','admin','interact','interact'),
  ('tutorats','admin','admin',null,null),
  ('tutEl','admin','admin','interact','admin'),
  ('ressources','interact','admin',null,null)
on conflict (coll) do update set r=excluded.r,w=excluded.w,self_r=excluded.self_r,self_w=excluded.self_w;

-- Niveau de la personne connectée : -1 en attente, 1 élève, 2 personnel, 3 propriétaire
create or replace function public.my_rank() returns int
language sql stable security definer set search_path=public as $$
  select coalesce((select case level when 'owner' then 3 when 'admin' then 2 when 'interact' then 1 else -1 end
                   from members where user_id = auth.uid()), -1)
$$;

create or replace function public.need(lvl text) returns int language sql immutable as $$
  select case lvl when 'view' then 1 when 'interact' then 1 when 'admin' then 2 when 'owner' then 3 else 3 end
$$;

create or replace function public.can(c text, id text, mode text) returns boolean
language sql stable security definer set search_path=public as $$
  select case
    when public.my_rank() >= 3 then true
    when public.my_rank() < 1 then false
    else coalesce((select
        public.my_rank() >= public.need(case when mode='r' then r else w end)
        or (id = auth.uid()::text and (case when mode='r' then self_r else self_w end) is not null
            and public.my_rank() >= public.need(case when mode='r' then self_r else self_w end))
      from rules where coll = c), public.my_rank() >= 2)
  end
$$;

alter table public.docs enable row level security;
alter table public.members enable row level security;
alter table public.rules enable row level security;

drop policy if exists docs_r on public.docs;
drop policy if exists docs_i on public.docs;
drop policy if exists docs_u on public.docs;
drop policy if exists docs_d on public.docs;
create policy docs_r on public.docs for select using (public.can(coll, doc_id, 'r'));
create policy docs_i on public.docs for insert with check (public.can(coll, doc_id, 'w'));
create policy docs_u on public.docs for update using (public.can(coll, doc_id, 'w')) with check (public.can(coll, doc_id, 'w'));
create policy docs_d on public.docs for delete using (public.can(coll, doc_id, 'w'));

drop policy if exists members_r on public.members;
create policy members_r on public.members for select using (user_id = auth.uid() or public.my_rank() >= 2);
drop policy if exists rules_r on public.rules;
create policy rules_r on public.rules for select using (true);

-- Courriels approuvés d'avance (ex. le personnel). À remplir dans Supabase, jamais dans ce dépôt public :
--   insert into public.auto_levels(email, level) values ('courriel@exemple.ca', 'admin');
create table if not exists public.auto_levels (
  email text primary key,
  level text not null check (level in ('interact','admin','owner'))
);
alter table public.auto_levels enable row level security;

-- Chaque nouveau compte : le tout premier devient propriétaire, un courriel approuvé d'avance reçoit son niveau,
-- les autres sont en attente d'approbation
create or replace function public.on_new_user() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  insert into members(user_id, email, level)
  values (new.id, coalesce(new.email,''), case when not exists(select 1 from members) then 'owner'
    else coalesce((select level from auto_levels where lower(email) = lower(new.email)), 'pending') end)
  on conflict (user_id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.on_new_user();

-- Changer le niveau d'un compte (personnel et propriétaire seulement)
create or replace function public.set_level(uid uuid, lvl text) returns void
language plpgsql security definer set search_path=public as $$
declare me int := public.my_rank(); target text;
begin
  select level into target from members where user_id = uid;
  if target is null then raise exception 'Compte introuvable'; end if;
  if me < 2 then raise exception 'Réservé au personnel'; end if;
  if lvl not in ('pending','interact','admin','owner','remove') then raise exception 'Niveau inconnu'; end if;
  if (lvl = 'owner' or target = 'owner') and me < 3 then raise exception 'Réservé au propriétaire'; end if;
  if target = 'owner' and (select count(*) from members where level='owner') < 2 then raise exception 'Il doit rester un propriétaire'; end if;
  if lvl = 'remove' then delete from auth.users where id = uid; else update members set level = lvl where user_id = uid; end if;
end $$;

-- Temps réel
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;

-- Les suppressions doivent aussi être envoyées en temps réel
alter table public.docs replica identity full;
