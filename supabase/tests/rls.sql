-- Teste de RLS (rodar no projeto Supabase de DESENVOLVIMENTO, Task 11). Tudo em transação, termina com rollback.
-- Falha com exceção se alguma conferência não bater.
begin;

-- Dois usuários de teste (fora de auth.users não há FK válida).
insert into auth.users (id, instance_id, aud, role, email)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-a@teste.local'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-b@teste.local');

-- Usuário A insere um título.
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
insert into public.titulos (titulo, tipo, genero, ano, situacao) values ('Duna', 'filme', 'ficcao_cientifica', 2021, 'assistido');

do $$ begin
  if (select count(*) from public.titulos) <> 1 then raise exception 'A deveria ver 1 título'; end if;
end $$;

-- Usuário B não enxerga nem altera o registro de A.
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';

do $$
declare n int;
begin
  if (select count(*) from public.titulos) <> 0 then raise exception 'B não deveria ver títulos de A'; end if;
  update public.titulos set titulo = 'invadido';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'B não deveria atualizar títulos de A'; end if;
  delete from public.titulos;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'B não deveria apagar títulos de A'; end if;
end $$;

-- B não consegue inserir em nome de A (with check).
do $$
begin
  begin
    insert into public.titulos (user_id, titulo, tipo, genero, ano, situacao)
    values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'x', 'filme', 'outro', 2000, 'assistido');
    raise exception 'B conseguiu inserir como A';
  exception when insufficient_privilege then null; -- 42501: violação de RLS
  end;
end $$;

-- B insere o próprio registro e não consegue repassá-lo a A (with check do update).
insert into public.titulos (titulo, tipo, genero, ano, situacao) values ('De B', 'filme', 'outro', 2000, 'assistido');
do $$
begin
  begin
    update public.titulos set user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    raise exception 'B conseguiu mudar user_id para A';
  exception when insufficient_privilege then null;
  end;
end $$;

-- anon não tem acesso à tabela.
set local role anon;
do $$
begin
  begin
    perform count(*) from public.titulos;
    raise exception 'anon conseguiu ler';
  exception when insufficient_privilege then null;
  end;
end $$;

-- A ainda tem o registro intacto.
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
do $$ begin
  if (select count(*) from public.titulos where titulo = 'Duna') <> 1 or (select count(*) from public.titulos) <> 1 then
    raise exception 'registro de A sumiu ou foi alterado';
  end if;
end $$;

rollback;
