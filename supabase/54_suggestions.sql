-- Caixa de sugestões da Home: qualquer visitante escreve uma ideia/melhoria; só o administrador lê.
-- Tabela FECHADA (ninguém lê nem escreve direto): tudo passa por funções que validam os campos.
--   suggestion_send(mensagem, apelido, idioma, visitante) -> qualquer visitante (anon) envia
--   suggestions_list()                                    -> só admin: lista (mais novas primeiro)
--   suggestions_unread_count()                            -> só admin: quantas ainda não foram lidas
--   suggestion_set_read(id, lida)                         -> só admin: marca como lida / não lida
--   suggestion_delete(id)                                 -> só admin: apaga
-- Contra abuso: no máximo 3 envios por dia por navegador (código aleatório já usado nas estatísticas),
-- 10 por dia por rede (guardamos só um resumo/hash do IP, nunca o IP) e 100 por hora no site todo.
-- É seguro rodar de novo.

create table if not exists public.suggestions (
  id         uuid primary key default gen_random_uuid(),
  message    text not null check (char_length(message) between 10 and 1000),
  author     text check (author is null or char_length(author) <= 40),
  lang       text check (lang is null or lang in ('pt','en')),
  visitor    text not null check (char_length(visitor) between 8 and 64),
  ip_hash    text,
  read       boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists suggestions_created_idx on public.suggestions (created_at desc);
create index if not exists suggestions_visitor_idx on public.suggestions (visitor, created_at);
create index if not exists suggestions_ip_idx on public.suggestions (ip_hash, created_at);

alter table public.suggestions enable row level security;
revoke all on table public.suggestions from anon, authenticated;

create or replace function public.suggestion_send(p_message text, p_author text, p_lang text, p_visitor text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_msg    text := btrim(coalesce(p_message, ''));
  v_author text := nullif(btrim(coalesce(p_author, '')), '');
  v_ip     text;
  v_hash   text;
begin
  if char_length(v_msg) < 10 then raise exception 'mensagem muito curta'; end if;
  if char_length(v_msg) > 1000 then raise exception 'mensagem muito longa'; end if;
  if v_author is not null and char_length(v_author) > 40 then v_author := left(v_author, 40); end if;
  if p_visitor is null or char_length(p_visitor) not between 8 and 64 then raise exception 'visitante inválido'; end if;

  begin
    v_ip := btrim(split_part(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ''), ',', 1));
  exception when others then
    v_ip := '';
  end;
  v_hash := case when coalesce(v_ip, '') = '' then null else md5('suggestion:' || v_ip) end;

  if (select count(*) from public.suggestions s where s.visitor = p_visitor and s.created_at > now() - interval '1 day') >= 3 then
    raise exception 'limite de envios por dia atingido';
  end if;
  if v_hash is not null and (select count(*) from public.suggestions s where s.ip_hash = v_hash and s.created_at > now() - interval '1 day') >= 10 then
    raise exception 'limite de envios desta rede atingido';
  end if;
  if (select count(*) from public.suggestions s where s.created_at > now() - interval '1 hour') >= 100 then
    raise exception 'muitos envios ao mesmo tempo, tente de novo em instantes';
  end if;

  insert into public.suggestions (message, author, lang, visitor, ip_hash)
  values (v_msg, v_author, case when p_lang in ('pt','en') then p_lang else null end, p_visitor, v_hash);
end $$;

create or replace function public.suggestions_list()
returns table (id uuid, message text, author text, lang text, read boolean, created_at timestamptz)
language plpgsql security definer set search_path = public stable as $$
begin
  if not public.is_admin() then raise exception 'apenas o administrador'; end if;
  return query
    select s.id, s.message, s.author, s.lang, s.read, s.created_at
    from public.suggestions s
    order by s.created_at desc
    limit 500;
end $$;

create or replace function public.suggestions_unread_count()
returns integer
language plpgsql security definer set search_path = public stable as $$
begin
  if not public.is_admin() then raise exception 'apenas o administrador'; end if;
  return (select count(*)::int from public.suggestions s where not s.read);
end $$;

create or replace function public.suggestion_set_read(p_id uuid, p_read boolean)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'apenas o administrador'; end if;
  update public.suggestions set read = coalesce(p_read, true) where id = p_id;
end $$;

create or replace function public.suggestion_delete(p_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'apenas o administrador'; end if;
  delete from public.suggestions where id = p_id;
end $$;

grant execute on function public.suggestion_send(text, text, text, text) to anon, authenticated;
grant execute on function public.suggestions_list() to authenticated;
grant execute on function public.suggestions_unread_count() to authenticated;
grant execute on function public.suggestion_set_read(uuid, boolean) to authenticated;
grant execute on function public.suggestion_delete(uuid) to authenticated;

-- Conferência: a tabela existe e começa vazia (0 sugestões).
select count(*) as sugestoes from public.suggestions;
