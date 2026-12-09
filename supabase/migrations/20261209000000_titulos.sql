-- Catálogo de filmes e séries: tabela titulos com RLS por usuário.

create table public.titulos (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  titulo        text not null check (char_length(btrim(titulo)) between 1 and 200),
  tipo          text not null check (tipo in ('filme', 'serie')),
  genero        text not null check (genero in (
                  'acao', 'animacao', 'aventura', 'comedia', 'documentario', 'drama',
                  'fantasia', 'ficcao_cientifica', 'romance', 'suspense', 'terror', 'outro')),
  ano           integer not null check (ano >= 1888),
  avaliacao     integer check (avaliacao between 1 and 5),
  situacao      text not null check (situacao in ('nao_assistido', 'assistindo', 'assistido')),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index titulos_user_id_criado_em_idx on public.titulos (user_id, criado_em);

-- Limite superior do ano depende de now() (não imutável): validado por trigger, que também carimba atualizado_em.
create function public.titulos_validar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.ano > extract(year from now())::int + 5 then
    raise exception 'ano fora do intervalo permitido' using errcode = '23514';
  end if;
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger titulos_validar
before insert or update on public.titulos
for each row execute function public.titulos_validar();

alter table public.titulos enable row level security;

revoke all on public.titulos from anon;
revoke truncate, references, trigger on public.titulos from authenticated;
-- Projeto criado sem "Grant API access to new tables automatically": concede explicitamente (RLS ainda filtra por dono).
grant select, insert, update, delete on public.titulos to authenticated;

create policy titulos_select on public.titulos for select to authenticated
  using (user_id = (select auth.uid()));
create policy titulos_insert on public.titulos for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy titulos_update on public.titulos for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy titulos_delete on public.titulos for delete to authenticated
  using (user_id = (select auth.uid()));
