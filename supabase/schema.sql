-- =====================================================================
-- Sistema de escala · estrutura do banco de dados (Supabase / Postgres)
-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em Run.
-- Pode rodar mais de uma vez sem problema.
-- =====================================================================

create extension if not exists "pgcrypto";

-- Funcionários do restaurante
create table if not exists funcionarios (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  funcao text not null,
  telefone text,
  cpf text unique,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
-- Papel na equipe (ex.: Abertura, Fechamento, Passador de chope, Gerente)
alter table funcionarios add column if not exists papel text;
-- true = funcionário fictício de exemplo (para demonstrar o sistema)
alter table funcionarios add column if not exists exemplo boolean not null default false;

-- Horário de cada funcionário por dia da semana (0 = domingo ... 6 = sábado).
-- Sem linha no dia = não trabalha. hora_fim menor que hora_inicio (ex.: 00:00)
-- significa que termina no dia seguinte.
create table if not exists horarios (
  id uuid primary key default gen_random_uuid(),
  funcionario_id uuid not null references funcionarios (id) on delete cascade,
  dia_semana smallint not null check (dia_semana between 0 and 6),
  hora_inicio time not null,
  hora_fim time not null,
  unique (funcionario_id, dia_semana)
);

-- Turnos de trabalho (ex.: Almoço, Jantar)
create table if not exists turnos (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  hora_inicio time not null,
  hora_fim time not null,
  ordem int not null default 0
);

-- Escala: quem trabalha em qual turno em qual dia
create table if not exists escalas (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  turno_id uuid not null references turnos (id) on delete cascade,
  funcionario_id uuid not null references funcionarios (id) on delete cascade,
  criado_em timestamptz not null default now(),
  unique (data, turno_id, funcionario_id)
);
create index if not exists escalas_data_idx on escalas (data);

-- Regras da casa: mínimo de pessoas por turno e função
-- dia_semana: 0 = domingo ... 6 = sábado; null = vale para todos os dias
create table if not exists regras (
  id uuid primary key default gen_random_uuid(),
  dia_semana smallint check (dia_semana between 0 and 6),
  turno_id uuid not null references turnos (id) on delete cascade,
  funcao text not null,
  minimo int not null default 1
);

-- Configurações gerais (chave e valor em texto)
create table if not exists configuracoes (
  chave text primary key,
  valor text not null
);

-- ---------------------------------------------------------------------
-- Acesso: só usuários logados cujo e-mail está na tabela `acessos`.
-- Para liberar alguém: crie o usuário em Authentication > Users e rode
--   insert into acessos (email) values ('email.da.pessoa@exemplo.com');
-- ---------------------------------------------------------------------
create table if not exists acessos (
  email text primary key check (email = lower(email)),
  criado_em timestamptz not null default now()
);
alter table acessos enable row level security;
-- Cada usuário logado só enxerga a própria linha; ninguém altera a lista pelo site
-- (só pelo painel do Supabase).
drop policy if exists "ver o proprio acesso" on acessos;
create policy "ver o proprio acesso" on acessos for select to authenticated
  using (email = lower(coalesce(auth.jwt() ->> 'email', '')));

-- true se o usuário logado está na lista de acessos.
create or replace function public.tem_acesso()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.acessos a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.tem_acesso() from public, anon;
grant execute on function public.tem_acesso() to authenticated;

alter table funcionarios enable row level security;
alter table turnos enable row level security;
alter table escalas enable row level security;
alter table regras enable row level security;
alter table configuracoes enable row level security;
alter table horarios enable row level security;

drop policy if exists "acesso aberto" on funcionarios;
drop policy if exists "acesso aberto" on turnos;
drop policy if exists "acesso aberto" on escalas;
drop policy if exists "acesso aberto" on regras;
drop policy if exists "acesso aberto" on configuracoes;
drop policy if exists "acesso aberto" on horarios;
drop policy if exists "equipe autorizada" on funcionarios;
drop policy if exists "equipe autorizada" on turnos;
drop policy if exists "equipe autorizada" on escalas;
drop policy if exists "equipe autorizada" on regras;
drop policy if exists "equipe autorizada" on configuracoes;
drop policy if exists "equipe autorizada" on horarios;

create policy "equipe autorizada" on funcionarios for all to authenticated
  using ((select public.tem_acesso())) with check ((select public.tem_acesso()));
create policy "equipe autorizada" on turnos for all to authenticated
  using ((select public.tem_acesso())) with check ((select public.tem_acesso()));
create policy "equipe autorizada" on escalas for all to authenticated
  using ((select public.tem_acesso())) with check ((select public.tem_acesso()));
create policy "equipe autorizada" on regras for all to authenticated
  using ((select public.tem_acesso())) with check ((select public.tem_acesso()));
create policy "equipe autorizada" on configuracoes for all to authenticated
  using ((select public.tem_acesso())) with check ((select public.tem_acesso()));
create policy "equipe autorizada" on horarios for all to authenticated
  using ((select public.tem_acesso())) with check ((select public.tem_acesso()));

-- ---------------------------------------------------------------------
-- Dados de exemplo (restaurante fictício Vila Tempero)
-- Os CPFs são fictícios e batem com a API de ponto de demonstração.
-- ---------------------------------------------------------------------
insert into turnos (nome, hora_inicio, hora_fim, ordem) values
  ('Almoço', '11:00', '15:30', 1),
  ('Jantar', '18:00', '23:30', 2)
on conflict (nome) do nothing;

insert into funcionarios (nome, funcao, telefone, cpf, exemplo) values
  ('Ana Souza',      'Salão',      '(11) 91234-0001', '12345678901', true),
  ('Bruno Lima',     'Cozinha',    '(11) 91234-0002', '23456789012', true),
  ('Carla Mendes',   'Caixa',      '(11) 91234-0003', '34567890123', true),
  ('Diego Alves',    'Cozinha',    '(11) 91234-0004', '45678901234', true),
  ('Elaine Costa',   'Salão',      '(11) 91234-0005', '56789012345', true),
  ('Fábio Rocha',    'Bar',        '(11) 91234-0006', '67890123456', true),
  ('Gabriela Nunes', 'Salão',      '(11) 91234-0007', '78901234567', true),
  ('Henrique Dias',  'Entregador', '(11) 91234-0008', '89012345678', true)
on conflict (cpf) do nothing;

insert into configuracoes (chave, valor) values
  ('folgas_minimas_semana', '1'),
  ('bloquear_fechar_e_abrir', 'true'),
  ('tolerancia_atraso_minutos', '10'),
  ('hora_extra_minutos', '30')
on conflict (chave) do nothing;

-- Regras de exemplo: todos os dias, 2 no salão e 1 na cozinha por turno;
-- sexta e sábado à noite, 3 no salão e 2 na cozinha.
insert into regras (dia_semana, turno_id, funcao, minimo)
select null, t.id, 'Salão', 2 from turnos t
where not exists (select 1 from regras);
insert into regras (dia_semana, turno_id, funcao, minimo)
select null, t.id, 'Cozinha', 1 from turnos t
where (select count(*) from regras) = 2;
insert into regras (dia_semana, turno_id, funcao, minimo)
select d, t.id, 'Salão', 3 from turnos t, unnest(array[5, 6]) as d
where t.nome = 'Jantar' and (select count(*) from regras) = 4;
insert into regras (dia_semana, turno_id, funcao, minimo)
select d, t.id, 'Cozinha', 2 from turnos t, unnest(array[5, 6]) as d
where t.nome = 'Jantar' and (select count(*) from regras) = 6;
